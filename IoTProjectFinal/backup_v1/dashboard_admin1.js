// ==============================
// IoT Smart Garden - Dashboard JS
// ==============================
// Connects to real backend API for sensor data and device control

// ============ CONFIGURATION ============
const API_BASE = '/api';  // Proxied to backend
const REFRESH_INTERVAL = 3000; // 3 seconds

// History arrays for charts
const tempHistory = [];
const humidityHistory = [];
const timeLabels = [];
const MAX_DATA_POINTS = 15;

// ============ API FUNCTIONS ============
async function fetchSensorData() {
    try {
        const res = await fetch(`${API_BASE}/sensors`);
        const result = await res.json();

        if (result.success) {
            return result.data;
        }
        console.error('API Error:', result.message);
        return null;
    } catch (err) {
        console.error('Fetch Error:', err);
        return null;
    }
}

async function fetchDevicesStatus() {
    try {
        const res = await fetch(`${API_BASE}/devices`);
        const result = await res.json();

        if (result.success) {
            return result.devices;
        }
        return [];
    } catch (err) {
        console.error('Fetch Devices Error:', err);
        return [];
    }
}

async function sendDeviceCommand(device, state) {
    try {
        const res = await fetch(`${API_BASE}/devices/control`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: device, status: state })
        });
        const result = await res.json();

        if (result.success) {
            console.log(`✅ Command sent: ${device} = ${state ? 'ON' : 'OFF'}`);
            return true;
        }
        console.error('Command Error:', result.message);
        return false;
    } catch (err) {
        console.error('Command Error:', err);
        return false;
    }
}

// ============ SENSOR DATA UPDATE ============
async function getSensorData() {
    const now = new Date();
    const currentTime = now.toLocaleTimeString();

    // Fetch real data from API
    const data = await fetchSensorData();

    let temp, humidity, lightVal;

    if (data) {
        temp = parseFloat(data.temp).toFixed(1);
        humidity = parseInt(data.hum);
        lightVal = parseInt(data.light);
    } else {
        // Fallback to simulated data if API fails
        temp = (Math.random() * 5 + 20).toFixed(1);
        humidity = Math.floor(Math.random() * 20 + 60);
        lightVal = Math.random() > 0.5 ? 100 : 0;
    }

    // Update realtime display
    const tempEl = document.getElementById('temp-value');
    const humEl = document.getElementById('humidity-value');

    if (tempEl) tempEl.textContent = temp;
    if (humEl) humEl.textContent = humidity;

    updateLightStatus(lightVal > 50);

    // Update chart data
    if (timeLabels.length >= MAX_DATA_POINTS) {
        timeLabels.shift();
        tempHistory.shift();
        humidityHistory.shift();
    }

    timeLabels.push(currentTime);
    tempHistory.push(parseFloat(temp));
    humidityHistory.push(humidity);

    updateCharts();
}

// ============ LIGHT SENSOR STATUS ============
function updateLightStatus(isOn) {
    const dot = document.getElementById("light-indicator");
    const text = document.getElementById("light-status-text");

    if (!dot || !text) return;

    if (isOn) {
        dot.classList.remove("off");
        dot.classList.add("on");
        text.textContent = "ON";
    } else {
        dot.classList.remove("on");
        dot.classList.add("off");
        text.textContent = "OFF";
    }
}

// ============ CHART.JS CONFIGURATION ============
function createChart(ctx, label, data, borderColor) {
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: timeLabels,
            datasets: [{
                label: label,
                data: data,
                borderColor: borderColor,
                tension: 0.3,
                fill: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

const tempChartCtx = document.getElementById('tempChart')?.getContext('2d');
const humidityChartCtx = document.getElementById('humidityChart')?.getContext('2d');

let tempChart, humidityChart;

function initializeCharts() {
    if (tempChartCtx) {
        tempChart = createChart(
            tempChartCtx,
            'Temperature (°C)',
            tempHistory,
            '#e74c3c'
        );
    }

    if (humidityChartCtx) {
        humidityChart = createChart(
            humidityChartCtx,
            'Humidity (%)',
            humidityHistory,
            '#3498db'
        );
    }
}

function updateCharts() {
    if (tempChart) {
        tempChart.data.labels = timeLabels;
        tempChart.data.datasets[0].data = tempHistory;
        tempChart.update();
    }

    if (humidityChart) {
        humidityChart.data.labels = timeLabels;
        humidityChart.data.datasets[0].data = humidityHistory;
        humidityChart.update();
    }
}

// ============ ACTUATOR CONTROL LOGIC ============
async function toggleActuator(actuatorId) {
    const btn = document.getElementById(`${actuatorId}-btn`);
    const statusP = document.getElementById(`${actuatorId}-status`);

    if (!btn || !statusP) return;

    // Determine new state
    let newState;

    if (actuatorId === 'door') {
        newState = btn.classList.contains('open');
    } else {
        newState = btn.classList.contains('off');
    }

    // Send command to backend
    const success = await sendDeviceCommand(actuatorId, newState);

    if (!success) {
        alert('Failed to send command. Please try again.');
        return;
    }

    // Update UI
    if (actuatorId === 'door') {
        if (newState) {
            btn.classList.remove('open');
            btn.classList.add('close');
            btn.textContent = 'Close Door';
            statusP.textContent = 'Status: OPEN';
        } else {
            btn.classList.remove('close');
            btn.classList.add('open');
            btn.textContent = 'Open Door';
            statusP.textContent = 'Status: CLOSED';
        }
    } else {
        if (newState) {
            btn.classList.remove('off');
            btn.classList.add('on');
            btn.textContent = 'Turn OFF';
            statusP.textContent = 'Status: ON';
        } else {
            btn.classList.remove('on');
            btn.classList.add('off');
            btn.textContent = 'Turn ON';
            statusP.textContent = 'Status: OFF';
        }
    }
}

// ============ CLOCK & WEATHER ============
function updateTime() {
    const el = document.getElementById('real-time-clock');
    if (el) {
        el.textContent = new Date().toLocaleTimeString();
    }
}

async function fetchWeather() {
    try {
        const res = await fetch(
            "https://api.open-meteo.com/v1/forecast?latitude=21.0285&longitude=105.8542&current_weather=true"
        );

        if (!res.ok) throw new Error("Weather API error");

        const data = await res.json();
        const temp = data.current_weather.temperature;
        const weatherCode = data.current_weather.weathercode;

        const tempEl = document.querySelector('.weather-temp');
        const condEl = document.querySelector('.weather-condition');

        if (tempEl) tempEl.textContent = `${temp} °C`;
        if (condEl) condEl.textContent = mapWeatherCode(weatherCode);

    } catch (err) {
        console.error(err);
        const condEl = document.querySelector('.weather-condition');
        if (condEl) condEl.textContent = "Weather unavailable";
    }
}

function mapWeatherCode(code) {
    const map = {
        0: "Trời quang",
        1: "Ít mây",
        2: "Mây rải rác",
        3: "Nhiều mây",
        45: "Sương mù",
        48: "Sương mù dày",
        51: "Mưa phùn nhẹ",
        61: "Mưa nhỏ",
        63: "Mưa vừa",
        65: "Mưa lớn",
        80: "Mưa rào",
        95: "Dông"
    };
    return map[code] || "Không xác định";
}

// ============ SYNC DEVICE STATUS ============
async function syncDeviceStatus() {
    const devices = await fetchDevicesStatus();

    if (devices.length === 0) return;

    const device = devices[0]; // Get first device (ESP32_P1)

    // Update LED button
    updateButtonState('led', device.led);
    updateButtonState('fan', device.fan);
    updateButtonState('door', device.door, true);
}

function updateButtonState(actuatorId, isOn, isDoor = false) {
    const btn = document.getElementById(`${actuatorId}-btn`);
    const statusP = document.getElementById(`${actuatorId}-status`);

    if (!btn || !statusP) return;

    if (isDoor) {
        if (isOn) {
            btn.classList.remove('open');
            btn.classList.add('close');
            btn.textContent = 'Close Door';
            statusP.textContent = 'Status: OPEN';
        } else {
            btn.classList.remove('close');
            btn.classList.add('open');
            btn.textContent = 'Open Door';
            statusP.textContent = 'Status: CLOSED';
        }
    } else {
        if (isOn) {
            btn.classList.remove('off');
            btn.classList.add('on');
            btn.textContent = 'Turn OFF';
            statusP.textContent = 'Status: ON';
        } else {
            btn.classList.remove('on');
            btn.classList.add('off');
            btn.textContent = 'Turn ON';
            statusP.textContent = 'Status: OFF';
        }
    }
}

// ============ DROPDOWN MENU ============
document.addEventListener("DOMContentLoaded", () => {
    const dashboardToggle = document.getElementById("dashboardToggle");
    const dashboardMenu = document.getElementById("dashboardMenu");
    const arrow = dashboardToggle?.querySelector(".arrow");

    if (dashboardToggle && dashboardMenu && arrow) {
        arrow.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();

            dashboardMenu.classList.toggle("show");
            arrow.style.transform = dashboardMenu.classList.contains("show")
                ? "rotate(180deg)"
                : "rotate(0deg)";
        });
    }
});

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', () => {
    console.log('🌱 IoT Smart Garden Dashboard loaded');

    initializeCharts();
    getSensorData();
    fetchWeather();
    updateTime();
    syncDeviceStatus();

    // Start periodic updates
    setInterval(getSensorData, REFRESH_INTERVAL);
    setInterval(updateTime, 1000);
    setInterval(fetchWeather, 10 * 60 * 1000);
    setInterval(syncDeviceStatus, 10000); // Sync device status every 10s
});
