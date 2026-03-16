// server/index.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// --- 1. KHO DỮ LIỆU (Giả lập phần cứng) ---
let gardenState = {
    sensors: {
        temp: 30,          // Nhiệt độ
        humidity: 60,      // Độ ẩm không khí
        soilMoisture: 55,  // <--- MỚI THÊM: Độ ẩm đất
        light: 400         // Ánh sáng
    },
    devices: {
        fan: false,    // Quạt (Mặc định tắt cho an toàn)
        led: false,    // Đèn
        door: false    // Cửa
    }
};

// --- 2. CÁC API (Cổng giao tiếp) ---

// API 1: Lấy thông số cảm biến hiện tại
// App gọi: GET http://<IP>:3000/api/v1/sensors
app.get('/api/v1/sensors', (req, res) => {
    // Logic giả lập biến động môi trường:
    // 1. Nhiệt độ: Dao động nhẹ từ 27.0 đến 31.0 độ
    const fakeTemp = (Math.random() * (31 - 27) + 27).toFixed(1);
    
    // 2. Độ ẩm không khí: Dao động từ 60% đến 80%
    const fakeHumid = Math.floor(Math.random() * (80 - 60) + 60);

    // 3. Độ ẩm đất: Dao động từ 50% đến 75% (<--- MỚI THÊM)
    const fakeSoil = Math.floor(Math.random() * (75 - 50) + 50);

    // Cập nhật giá trị mới vào kho
    gardenState.sensors.temp = fakeTemp;
    gardenState.sensors.humidity = fakeHumid;
    gardenState.sensors.soilMoisture = fakeSoil; // <--- Cập nhật độ ẩm đất

    console.log("📡 App lấy dữ liệu:", gardenState.sensors);
    res.json(gardenState.sensors);
});

// API 2: Điều khiển thiết bị
// App gọi: POST http://<IP>:3000/api/v1/devices/control
app.post('/api/v1/devices/control', (req, res) => {
    const { id, status } = req.body;

    if (gardenState.devices.hasOwnProperty(id)) {
        gardenState.devices[id] = status;
        console.log(`⚡ Đã nhận lệnh: ${status ? 'BẬT' : 'TẮT'} thiết bị [${id}]`);
        res.json({ success: true, message: "Đã thực thi lệnh!" });
    } else {
        res.status(400).json({ success: false, message: "Thiết bị không tồn tại!" });
    }
});

// API 3: Lấy trạng thái thiết bị (để đồng bộ khi App mới mở lên)
app.get('/api/v1/devices', (req, res) => {
    res.json(gardenState.devices);
});

// --- 3. KHỞI ĐỘNG SERVER ---
const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`==========================================`);
    console.log(`🚀 SERVER ĐÃ CHẠY TẠI PORT ${PORT}`);
    console.log(`Link test giả lập: http://localhost:${PORT}/api/v1/sensors`);
    console.log(`Nếu chạy máy ảo Android: API là http://10.0.2.2:${PORT}/api/v1`);
    console.log(`==========================================`);
});