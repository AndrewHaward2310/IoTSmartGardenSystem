/**
 * IoT Smart Garden - MQTT Handler
 * ================================
 * Standalone MQTT client that:
 * - Subscribes to ESP32 sensor data topics
 * - Stores data in MongoDB time-series
 * - Updates realtime state cache
 * - Publishes control commands to ESP32
 */

const mqtt = require('mqtt');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');

// ============ CONFIGURATION ============
const MQTT_HOST = process.env.MQTT_HOST || 'localhost';
const MQTT_PORT = process.env.MQTT_PORT || 1883;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://root:mongo_secret@localhost:27017/smartgarden?authSource=admin';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Topics
const TOPIC_DATA = 'home/+/data';     // ESP32 sensor data
const TOPIC_CMD = 'home/+/cmd';       // Commands to ESP32
const TOPIC_STATUS = 'home/+/status'; // Device online/offline

// ============ DATABASE CONNECTIONS ============
let mongoDb;
let redisClient;

async function connectDatabases() {
    try {
        // MongoDB
        const mongoClient = new MongoClient(MONGO_URL);
        await mongoClient.connect();
        mongoDb = mongoClient.db('smartgarden');
        console.log('✅ MongoDB connected');

        // Redis
        redisClient = createClient({ url: REDIS_URL });
        await redisClient.connect();
        console.log('✅ Redis connected');

    } catch (err) {
        console.error('❌ Database connection failed:', err);
        process.exit(1);
    }
}

// ============ MQTT CLIENT ============
let mqttClient; // Biến global để dùng cho sendStateToDevice

function startMqttClient() {
    const client = mqtt.connect(`mqtt://${MQTT_HOST}:${MQTT_PORT}`, {
        clientId: `iot-handler-${Date.now()}`,
        clean: true,
        reconnectPeriod: 5000
    });

    client.on('connect', () => {
        console.log('✅ MQTT connected to', `${MQTT_HOST}:${MQTT_PORT}`);

        // Subscribe to topics (thêm sync_request)
        const TOPIC_SYNC = 'home/+/sync_request';
        client.subscribe([TOPIC_DATA, TOPIC_STATUS, TOPIC_SYNC], { qos: 1 }, (err) => {
            if (err) {
                console.error('❌ Subscribe error:', err);
            } else {
                console.log('📡 Subscribed to:', TOPIC_DATA, TOPIC_STATUS, TOPIC_SYNC);
            }
        });
    });

    client.on('message', async (topic, message) => {
        try {
            const parts = topic.split('/');
            const deviceId = parts[1];
            const messageType = parts[2];

            console.log(`📥 [${deviceId}] ${messageType}:`, message.toString());

            if (messageType === 'data') {
                await handleSensorData(deviceId, message);
            } else if (messageType === 'status') {
                await handleDeviceStatus(deviceId, message);
            } else if (messageType === 'sync_request') {
                // ESP32 yêu cầu đồng bộ trạng thái khi kết nối
                await sendCurrentStateToDevice(client, deviceId);
            }

        } catch (err) {
            console.error('❌ Message handling error:', err);
        }
    });

    client.on('error', (err) => {
        console.error('❌ MQTT error:', err.message);
    });

    client.on('reconnect', () => {
        console.log('🔄 MQTT reconnecting...');
    });

    client.on('close', () => {
        console.log('🔌 MQTT connection closed');
    });

    mqttClient = client;
    return client;
}

// ============ GỬI TRẠNG THÁI HIỆN TẠI CHO ESP32 ============
async function sendCurrentStateToDevice(client, deviceId) {
    try {
        // Lấy trạng thái từ MongoDB
        const state = await mongoDb.collection('realtime_state').findOne({ device_id: deviceId });

        // Nếu chưa có state, tạo mặc định
        const devices = state?.devices || { led: 0, fan: 0, door: 0 };

        const syncMessage = {
            led: devices.led ? 1 : 0,
            fan: devices.fan ? 1 : 0,
            door: devices.door ? 1 : 0
        };

        const topic = `home/${deviceId}/cmd`;
        client.publish(topic, JSON.stringify(syncMessage), { qos: 1 });

        console.log(`📤 Sent initial state to ${deviceId}:`, syncMessage);

    } catch (err) {
        console.error('❌ Send state error:', err);
    }
}

// ============ SENSOR DATA HANDLER ============
async function handleSensorData(deviceId, message) {
    try {
        const data = JSON.parse(message.toString());
        const timestamp = new Date();

        // Store in MongoDB time-series
        await mongoDb.collection('sensor_readings').insertOne({
            device_id: deviceId,
            timestamp: timestamp,
            readings: {
                temperature: parseFloat(data.temp) || 0,
                humidity: parseFloat(data.hum) || 0,
                light: parseInt(data.light) || 0,
                soil_moisture: parseInt(data.soilMoisture) || 0
            }
        });

        // Update realtime state với cả trạng thái thiết bị
        await mongoDb.collection('realtime_state').updateOne(
            { device_id: deviceId },
            {
                $set: {
                    last_update: timestamp,
                    sensors: {
                        temperature: parseFloat(data.temp) || 0,
                        humidity: parseFloat(data.hum) || 0,
                        light: parseInt(data.light) || 0
                    },
                    // Thêm trạng thái thiết bị để đồng bộ với web
                    devices: {
                        led: parseInt(data.ledState) || 0,
                        fan: parseInt(data.fanState) || 0,
                        door: parseInt(data.doorState) || 0
                    },
                    is_online: true
                }
            },
            { upsert: true }
        );

        // Cache in Redis (60s TTL)
        await redisClient.setEx(`sensor:${deviceId}`, 60, JSON.stringify({
            temp: data.temp,
            hum: data.hum,
            light: data.light,
            timestamp: timestamp.toISOString()
        }));

        // Check alerts (temperature threshold)
        if (parseFloat(data.temp) > 35) {
            await mongoDb.collection('alerts').insertOne({
                device_id: deviceId,
                type: 'high_temperature',
                message: `Temperature exceeded 35°C: ${data.temp}°C`,
                threshold: { value: 35, unit: '°C' },
                actual_value: parseFloat(data.temp),
                timestamp: timestamp,
                acknowledged: false
            });
            console.log('⚠️ Alert: High temperature detected!');
        }

        console.log(`💾 Stored sensor data for ${deviceId}`);

    } catch (err) {
        console.error('❌ Sensor data handling error:', err);
    }
}

// ============ DEVICE STATUS HANDLER ============
async function handleDeviceStatus(deviceId, message) {
    try {
        const status = message.toString().toLowerCase();
        const isOnline = status === 'online' || status === '1';

        await mongoDb.collection('realtime_state').updateOne(
            { device_id: deviceId },
            {
                $set: {
                    is_online: isOnline,
                    last_seen: new Date()
                }
            },
            { upsert: true }
        );

        console.log(`📊 Device ${deviceId} is ${isOnline ? 'ONLINE' : 'OFFLINE'}`);

    } catch (err) {
        console.error('❌ Status handling error:', err);
    }
}

// ============ OFFLINE DETECTION ============
async function checkOfflineDevices() {
    try {
        const threshold = new Date(Date.now() - 60000); // 60 seconds

        const result = await mongoDb.collection('realtime_state').updateMany(
            {
                is_online: true,
                last_update: { $lt: threshold }
            },
            {
                $set: { is_online: false }
            }
        );

        if (result.modifiedCount > 0) {
            console.log(`⚠️ Marked ${result.modifiedCount} device(s) as offline`);
        }

    } catch (err) {
        console.error('❌ Offline check error:', err);
    }
}

// ============ MAIN ============
async function main() {
    console.log('==========================================');
    console.log('🌱 IoT Smart Garden - MQTT Handler');
    console.log('==========================================');

    await connectDatabases();
    startMqttClient();

    // Check for offline devices every 30 seconds
    setInterval(checkOfflineDevices, 30000);

    console.log('🚀 MQTT Handler is running...');
}

main().catch(console.error);

// ============ GRACEFUL SHUTDOWN ============
process.on('SIGTERM', async () => {
    console.log('🛑 Shutting down...');
    await redisClient?.quit();
    process.exit(0);
});
