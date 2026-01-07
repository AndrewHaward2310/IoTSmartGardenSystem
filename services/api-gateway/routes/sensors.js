/**
 * Sensor Routes
 * =============
 * GET /api/sensors - Get realtime sensor data
 * GET /api/sensors/history - Get sensor history
 * GET /api/sensors/:deviceId - Get specific device sensors
 */

const express = require('express');
const router = express.Router();

// ============ GET / - Realtime Sensor Data ============
router.get('/', async (req, res) => {
    try {
        const deviceId = req.query.device_id || 'ESP32_P1';

        // Try Redis cache first
        const cached = await req.redisClient.get(`sensor:${deviceId}`);
        if (cached) {
            return res.json({
                success: true,
                source: 'cache',
                data: JSON.parse(cached)
            });
        }

        // Fallback to MongoDB
        const state = await req.mongoDb.collection('realtime_state').findOne({ device_id: deviceId });

        if (!state) {
            // Return simulated data if no real data
            return res.json({
                success: true,
                source: 'simulated',
                data: {
                    temp: (Math.random() * 5 + 25).toFixed(1),
                    hum: Math.floor(Math.random() * 20 + 60),
                    light: Math.floor(Math.random() * 100),
                    timestamp: new Date().toISOString()
                }
            });
        }

        res.json({
            success: true,
            source: 'database',
            data: {
                temp: state.sensors?.temperature || 0,
                hum: state.sensors?.humidity || 0,
                light: state.sensors?.light || 0,
                soilMoisture: state.sensors?.soil_moisture || 0,
                timestamp: state.last_update,
                is_online: state.is_online
            }
        });

    } catch (err) {
        console.error('Get sensors error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /history - Sensor History ============
router.get('/history', async (req, res) => {
    try {
        const deviceId = req.query.device_id || 'ESP32_P1';
        const hours = parseInt(req.query.hours) || 24;
        const limit = parseInt(req.query.limit) || 100;

        const since = new Date(Date.now() - hours * 60 * 60 * 1000);

        const readings = await req.mongoDb.collection('sensor_readings')
            .find({
                device_id: deviceId,
                timestamp: { $gte: since }
            })
            .sort({ timestamp: -1 })
            .limit(limit)
            .toArray();

        // Format for charts
        const formatted = readings.map(r => ({
            time: r.timestamp,
            temp: r.readings?.temperature,
            hum: r.readings?.humidity,
            light: r.readings?.light
        })).reverse();

        res.json({
            success: true,
            device_id: deviceId,
            count: formatted.length,
            data: formatted
        });

    } catch (err) {
        console.error('Get sensor history error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /stats - Aggregated Statistics ============
router.get('/stats', async (req, res) => {
    try {
        const deviceId = req.query.device_id || 'ESP32_P1';
        const hours = parseInt(req.query.hours) || 24;

        const since = new Date(Date.now() - hours * 60 * 60 * 1000);

        const stats = await req.mongoDb.collection('sensor_readings').aggregate([
            {
                $match: {
                    device_id: deviceId,
                    timestamp: { $gte: since }
                }
            },
            {
                $group: {
                    _id: null,
                    avgTemp: { $avg: '$readings.temperature' },
                    minTemp: { $min: '$readings.temperature' },
                    maxTemp: { $max: '$readings.temperature' },
                    avgHum: { $avg: '$readings.humidity' },
                    minHum: { $min: '$readings.humidity' },
                    maxHum: { $max: '$readings.humidity' },
                    count: { $sum: 1 }
                }
            }
        ]).toArray();

        const result = stats[0] || {
            avgTemp: 0, minTemp: 0, maxTemp: 0,
            avgHum: 0, minHum: 0, maxHum: 0,
            count: 0
        };

        res.json({
            success: true,
            device_id: deviceId,
            period_hours: hours,
            stats: {
                temperature: {
                    avg: result.avgTemp?.toFixed(1) || 0,
                    min: result.minTemp?.toFixed(1) || 0,
                    max: result.maxTemp?.toFixed(1) || 0
                },
                humidity: {
                    avg: result.avgHum?.toFixed(0) || 0,
                    min: result.minHum || 0,
                    max: result.maxHum || 0
                },
                readings_count: result.count
            }
        });

    } catch (err) {
        console.error('Get stats error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /:deviceId - Specific Device ============
router.get('/:deviceId', async (req, res) => {
    try {
        const { deviceId } = req.params;

        const state = await req.mongoDb.collection('realtime_state').findOne({ device_id: deviceId });

        if (!state) {
            return res.status(404).json({ success: false, message: 'Device not found' });
        }

        res.json({
            success: true,
            data: state
        });

    } catch (err) {
        console.error('Get device sensors error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
