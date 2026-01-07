/**
 * IoT Smart Garden - API Gateway
 * ==============================
 * Main entry point for all REST API requests
 * Connects to PostgreSQL (users), MongoDB (sensors), Redis (cache)
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');
const mqtt = require('mqtt');

// Import routes
const authRoutes = require('./routes/auth');
const sensorRoutes = require('./routes/sensors');
const deviceRoutes = require('./routes/devices');
const gardenRoutes = require('./routes/gardens');

const app = express();
const PORT = process.env.PORT || 3000;

// ============ MIDDLEWARE ============
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// ============ DATABASE CONNECTIONS ============
// PostgreSQL
const pgPool = new Pool({
    connectionString: process.env.POSTGRES_URL || 'postgresql://iot_admin:iot_secret_2026@localhost:5432/smartgarden'
});

// MongoDB
let mongoDb;
const mongoClient = new MongoClient(
    process.env.MONGO_URL || 'mongodb://root:mongo_secret@localhost:27017/smartgarden?authSource=admin'
);

// Redis
const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// MQTT Client
const mqttClient = mqtt.connect(`mqtt://${process.env.MQTT_HOST || 'localhost'}:${process.env.MQTT_PORT || 1883}`);

// ============ CONNECT TO SERVICES ============
async function connectServices() {
    try {
        // PostgreSQL
        await pgPool.query('SELECT 1');
        console.log('✅ PostgreSQL connected');

        // MongoDB
        await mongoClient.connect();
        mongoDb = mongoClient.db('smartgarden');
        console.log('✅ MongoDB connected');

        // Redis
        await redisClient.connect();
        console.log('✅ Redis connected');

        // MQTT
        mqttClient.on('connect', () => {
            console.log('✅ MQTT connected');
            // Subscribe to ESP32 data topics
            mqttClient.subscribe('home/+/data', (err) => {
                if (!err) console.log('📡 Subscribed to sensor data topics');
            });
        });

        mqttClient.on('error', (err) => {
            console.error('❌ MQTT error:', err.message);
        });

    } catch (err) {
        console.error('❌ Failed to connect to services:', err);
        process.exit(1);
    }
}

// ============ MQTT MESSAGE HANDLER ============
mqttClient.on('message', async (topic, message) => {
    try {
        const data = JSON.parse(message.toString());
        const deviceId = topic.split('/')[1]; // Extract device ID from topic

        console.log(`📥 Received from ${deviceId}:`, data);

        // Store in MongoDB
        if (mongoDb) {
            await mongoDb.collection('sensor_readings').insertOne({
                device_id: deviceId,
                timestamp: new Date(),
                readings: {
                    temperature: data.temp,
                    humidity: data.hum,
                    light: data.light
                }
            });

            // Update realtime state
            await mongoDb.collection('realtime_state').updateOne(
                { device_id: deviceId },
                {
                    $set: {
                        last_update: new Date(),
                        sensors: {
                            temperature: data.temp,
                            humidity: data.hum,
                            light: data.light
                        },
                        is_online: true
                    }
                },
                { upsert: true }
            );

            // Cache in Redis (expires in 60s)
            await redisClient.setEx(`sensor:${deviceId}`, 60, JSON.stringify({
                temp: data.temp,
                hum: data.hum,
                light: data.light,
                timestamp: new Date().toISOString()
            }));
        }
    } catch (err) {
        console.error('❌ Error processing MQTT message:', err);
    }
});

// ============ ATTACH DB TO REQUEST ============
app.use((req, res, next) => {
    req.pgPool = pgPool;
    req.mongoDb = mongoDb;
    req.redisClient = redisClient;
    req.mqttClient = mqttClient;
    next();
});

// ============ ROUTES ============
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/sensors', sensorRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/gardens', gardenRoutes);

// Legacy routes for compatibility with existing frontends
app.use('/api/v1/sensors', sensorRoutes);
app.use('/api/v1/devices', deviceRoutes);

// Legacy login/register routes (for IoTProjectFinal frontend)
app.post('/api/login', async (req, res) => {
    // Forward to auth login
    req.url = '/login';
    authRoutes(req, res);
});

app.post('/api/register', async (req, res) => {
    // Forward to auth register
    req.url = '/register';
    authRoutes(req, res);
});

// ============ ERROR HANDLER ============
app.use((err, req, res, next) => {
    console.error('❌ Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error'
    });
});

// ============ 404 HANDLER ============
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// ============ START SERVER ============
connectServices().then(() => {
    app.listen(PORT, '0.0.0.0', () => {
        console.log('==========================================');
        console.log(`🚀 API Gateway running on port ${PORT}`);
        console.log(`📍 Health: http://localhost:${PORT}/health`);
        console.log('==========================================');
    });
});

// ============ GRACEFUL SHUTDOWN ============
process.on('SIGTERM', async () => {
    console.log('🛑 Shutting down...');
    await pgPool.end();
    await mongoClient.close();
    await redisClient.quit();
    mqttClient.end();
    process.exit(0);
});
