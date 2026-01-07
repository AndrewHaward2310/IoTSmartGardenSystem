/**
 * Device Control Routes
 * =====================
 * GET /api/devices - Get all devices status
 * POST /api/devices/control - Send control command to device
 * GET /api/devices/:deviceId - Get specific device
 */

const express = require('express');
const router = express.Router();

// ============ GET / - All Devices Status ============
router.get('/', async (req, res) => {
    try {
        const gardenId = req.query.garden_id;

        // Get device states from MongoDB
        const states = await req.mongoDb.collection('realtime_state').find({}).toArray();

        // Format response - dùng số 0/1 cho nhất quán với ESP32
        const devices = states.map(s => ({
            device_id: s.device_id,
            is_online: s.is_online,
            last_update: s.last_update,
            sensors: s.sensors || {},
            led: s.devices?.led ?? 0,
            fan: s.devices?.fan ?? 0,
            door: s.devices?.door ?? 0
        }));

        // If no real devices, return default state for ESP32_P1
        if (devices.length === 0) {
            return res.json({
                success: true,
                devices: [{
                    device_id: 'ESP32_P1',
                    is_online: false,
                    led: false,
                    fan: false,
                    door: false
                }]
            });
        }

        res.json({ success: true, devices });

    } catch (err) {
        console.error('Get devices error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ POST /control - Send Control Command ============
router.post('/control', async (req, res) => {
    try {
        const { device_id = 'ESP32_P1', id, device, status, state } = req.body;

        // Normalize input (support different formats from web/mobile)
        const deviceType = id || device; // 'led', 'fan', 'door'
        const deviceState = status !== undefined ? status : state; // true/false or 1/0

        if (!deviceType) {
            return res.status(400).json({ success: false, message: 'Device type required' });
        }

        // Build MQTT message
        const mqttMessage = {};
        mqttMessage[deviceType] = deviceState ? 1 : 0;

        // Special handling for door (servo angle)
        if (deviceType === 'door') {
            mqttMessage[deviceType] = deviceState ? 90 : 0; // 90° open, 0° closed
        }

        const topic = `home/${device_id}/cmd`;

        console.log(`📤 Sending to ${topic}:`, mqttMessage);

        // Publish to MQTT
        req.mqttClient.publish(topic, JSON.stringify(mqttMessage), { qos: 1 }, async (err) => {
            if (err) {
                console.error('MQTT publish error:', err);
                return res.status(500).json({ success: false, message: 'Failed to send command' });
            }

            // Update state in MongoDB
            const updateField = `devices.${deviceType}`;
            await req.mongoDb.collection('realtime_state').updateOne(
                { device_id: device_id },
                {
                    $set: {
                        [updateField]: !!deviceState,
                        last_command: new Date()
                    }
                },
                { upsert: true }
            );

            // Log the action
            await req.mongoDb.collection('device_logs').insertOne({
                device_id: device_id,
                action: `${deviceType}_${deviceState ? 'on' : 'off'}`,
                triggered_by: req.user?.id || 'anonymous',
                timestamp: new Date(),
                result: 'success'
            });

            res.json({
                success: true,
                message: `Command sent: ${deviceType} = ${deviceState ? 'ON' : 'OFF'}`,
                device_id: device_id,
                device: deviceType,
                state: !!deviceState
            });
        });

    } catch (err) {
        console.error('Control device error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /:deviceId - Specific Device Info ============
router.get('/:deviceId', async (req, res) => {
    try {
        const { deviceId } = req.params;

        // Get from PostgreSQL (device config)
        const pgResult = await req.pgPool.query(
            'SELECT * FROM devices WHERE device_id = $1',
            [deviceId]
        );

        // Get from MongoDB (realtime state)
        const state = await req.mongoDb.collection('realtime_state').findOne({ device_id: deviceId });

        if (!pgResult.rows[0] && !state) {
            return res.status(404).json({ success: false, message: 'Device not found' });
        }

        res.json({
            success: true,
            device: {
                ...pgResult.rows[0],
                realtime: state
            }
        });

    } catch (err) {
        console.error('Get device error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /logs/:deviceId - Device Action Logs ============
router.get('/logs/:deviceId', async (req, res) => {
    try {
        const { deviceId } = req.params;
        const limit = parseInt(req.query.limit) || 50;

        const logs = await req.mongoDb.collection('device_logs')
            .find({ device_id: deviceId })
            .sort({ timestamp: -1 })
            .limit(limit)
            .toArray();

        res.json({
            success: true,
            device_id: deviceId,
            logs
        });

    } catch (err) {
        console.error('Get device logs error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
