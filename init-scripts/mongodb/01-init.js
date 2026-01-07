// MongoDB Init Script for Smart Garden IoT
// =========================================

// Switch to smartgarden database
db = db.getSiblingDB('smartgarden');

// ============ SENSOR READINGS COLLECTION ============
db.createCollection('sensor_readings', {
    timeseries: {
        timeField: 'timestamp',
        metaField: 'device_id',
        granularity: 'seconds'
    },
    expireAfterSeconds: 2592000 // 30 days retention
});

// Create indexes for sensor_readings
db.sensor_readings.createIndex({ 'device_id': 1, 'timestamp': -1 });
db.sensor_readings.createIndex({ 'garden_id': 1, 'timestamp': -1 });

// ============ DEVICE LOGS COLLECTION ============
db.createCollection('device_logs');
db.device_logs.createIndex({ 'device_id': 1, 'timestamp': -1 });
db.device_logs.createIndex({ 'action': 1 });
db.device_logs.createIndex({ 'triggered_by': 1 });

// ============ ALERTS COLLECTION ============
db.createCollection('alerts');
db.alerts.createIndex({ 'garden_id': 1, 'timestamp': -1 });
db.alerts.createIndex({ 'type': 1, 'acknowledged': 1 });

// ============ REALTIME STATE COLLECTION ============
// Stores the latest state of each device for quick access
db.createCollection('realtime_state');
db.realtime_state.createIndex({ 'device_id': 1 }, { unique: true });

// Insert sample sensor data
db.sensor_readings.insertMany([
    {
        device_id: 'ESP32_P1',
        garden_id: 'default',
        timestamp: new Date(),
        readings: {
            temperature: 25.5,
            humidity: 60,
            light: 100,
            soil_moisture: 45
        }
    }
]);

// Insert initial realtime state
db.realtime_state.insertOne({
    device_id: 'ESP32_P1',
    last_update: new Date(),
    sensors: {
        temperature: 25.5,
        humidity: 60,
        light: 100
    },
    devices: {
        led: false,
        fan: false,
        door: false
    },
    is_online: false
});

print('MongoDB initialized successfully!');
