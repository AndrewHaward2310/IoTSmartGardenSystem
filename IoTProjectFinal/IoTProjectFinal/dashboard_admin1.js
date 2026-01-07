// ==============================
// IoT Smart Garden - Admin Dashboard v2
// ==============================
// Device Controls: LED, FAN, DOOR (matching ESP32 .ino)
// Sensors: Temperature, Humidity, Light

// ============ CONFIGURATION ============
const API_BASE = '/api';
const REFRESH_INTERVAL = 3000; // 3 seconds
const DEVICE_ID = 'ESP32_P1';

// History arrays for charts
const tempHistory = [];
const humidityHistory = [];
const timeLabels = [];
const MAX_DATA_POINTS = 20;

// Device states
let deviceStates = {
    led: false,
    fan: false,
    door: false // false = closed (0°), true = open (90°)
};

// ============ API FUNCTIONS ============
async function fetchSensorData() {
    try {
        const res = await fetch(`${API_BASE}/sensors?device_id=${DEVICE_ID}`);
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
        if (result.success && result.devices.length > 0) {
            return result.devices[0];
        }
        return null;
    } catch (err) {
        console.error('Fetch Devices Error:', err);
        return null;
    }
}

async function sendDeviceCommand(device, state) {
    try {
        const res = await fetch(`${API_BASE}/devices/control`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                device_id: DEVICE_ID,
                id: device,
                status: state
            })
        });
        const result = await res.json();
        if (result.success) {
            console.log(`✅ Command sent: ${device} = ${state ? 'ON' : 'OFF'}`);
            showToast(`${device.toUpperCase()} ${state ? 'ON' : 'OFF'}`, 'success');
            return true;
        }
        console.error('Command Error:', result.message);
        showToast('Failed to send command', 'error');
        return false;
    } catch (err) {
        console.error('Command Error:', err);
        showToast('Connection error', 'error');
        return false;
    }
}

// ============ DEVICE CONTROL ============
async function toggleDevice(device) {
    const btn = document.getElementById(`${device}-btn`);
    const statusEl = document.getElementById(`${device}-status`);

    if (!btn || !statusEl) return;

    // Determine new state
    let newState;
    if (device === 'door') {
        newState = btn.classList.contains('open'); // If "open" button, clicking opens door
    } else {
        newState = btn.classList.contains('off'); // If "off" button, clicking turns on
    }

    // Update UI immediately (optimistic update)
    updateDeviceUI(device, newState);

    // Send command to backend
    const success = await sendDeviceCommand(device, newState);

    if (!success) {
        // Revert on failure
        updateDeviceUI(device, !newState);
    } else {
        deviceStates[device] = newState;
    }
}

function updateDeviceUI(device, isOn) {
    const btn = document.getElementById(`${device}-btn`);
    const statusEl = document.getElementById(`${device}-status`);

    if (!btn || !statusEl) return;

    if (device === 'door') {
        if (isOn) {
            btn.classList.remove('open');
            btn.classList.add('close');
            btn.textContent = 'Close Door';
            statusEl.textContent = 'Status: OPEN (90°)';
        } else {
            btn.classList.remove('close');
            btn.classList.add('open');
            btn.textContent = 'Open Door';
            statusEl.textContent = 'Status: CLOSED (0°)';
        }
    } else {
        if (isOn) {
            btn.classList.remove('off');
            btn.classList.add('on');
            btn.textContent = 'Turn OFF';
            statusEl.textContent = 'Status: ON';
        } else {
            btn.classList.remove('on');
            btn.classList.add('off');
            btn.textContent = 'Turn ON';
            statusEl.textContent = 'Status: OFF';
        }
    }
}

// ============ SENSOR DATA UPDATE ============
async function updateSensorData() {
    const now = new Date();
    const currentTime = now.toLocaleTimeString();

    const data = await fetchSensorData();

    let temp, humidity, lightVal;

    if (data) {
        temp = parseFloat(data.temp).toFixed(1);
        humidity = parseInt(data.hum);
        lightVal = parseInt(data.light);
    } else {
        // Fallback to simulated data
        temp = (Math.random() * 10 + 22).toFixed(1);
        humidity = Math.floor(Math.random() * 30 + 50);
        lightVal = Math.random() > 0.5 ? 100 : 0;
    }

    // Update display
    const tempEl = document.getElementById('temp-value');
    const humEl = document.getElementById('humidity-value');

    if (tempEl) tempEl.textContent = temp;
    if (humEl) humEl.textContent = humidity;

    // Update CSS variables for circle progress
    document.documentElement.style.setProperty('--temp-percent', `${(temp / 50) * 100}%`);
    document.documentElement.style.setProperty('--hum-percent', `${humidity}%`);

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

// ============ SYNC DEVICE STATUS ============
async function syncDeviceStatus() {
    const device = await fetchDevicesStatus();

    if (!device) return;

    // Update UI based on server state (server is source of truth)
    if (device.led !== undefined) {
        deviceStates.led = !!device.led;
        updateDeviceUI('led', !!device.led);
    }
    if (device.fan !== undefined) {
        deviceStates.fan = !!device.fan;
        updateDeviceUI('fan', !!device.fan);
    }
    if (device.door !== undefined) {
        deviceStates.door = !!device.door;
        updateDeviceUI('door', !!device.door);
    }
}

// ============ CHART.JS ============
let tempChart, humidityChart;

function initializeCharts() {
    const tempCtx = document.getElementById('tempChart')?.getContext('2d');
    const humCtx = document.getElementById('humidityChart')?.getContext('2d');

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: 'rgba(255, 255, 255, 0.7)',
                    font: { family: 'Inter' }
                }
            }
        },
        scales: {
            x: {
                ticks: { color: 'rgba(255, 255, 255, 0.5)' },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            },
            y: {
                beginAtZero: true,
                ticks: { color: 'rgba(255, 255, 255, 0.5)' },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            }
        }
    };

    if (tempCtx) {
        tempChart = new Chart(tempCtx, {
            type: 'line',
            data: {
                labels: timeLabels,
                datasets: [{
                    label: 'Temperature (°C)',
                    data: tempHistory,
                    borderColor: '#ff4757',
                    backgroundColor: 'rgba(255, 71, 87, 0.2)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: chartOptions
        });
    }

    if (humCtx) {
        humidityChart = new Chart(humCtx, {
            type: 'line',
            data: {
                labels: timeLabels,
                datasets: [{
                    label: 'Humidity (%)',
                    data: humidityHistory,
                    borderColor: '#00d9ff',
                    backgroundColor: 'rgba(0, 217, 255, 0.2)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: chartOptions
        });
    }
}

function updateCharts() {
    if (tempChart) {
        tempChart.data.labels = timeLabels;
        tempChart.data.datasets[0].data = tempHistory;
        tempChart.update('none');
    }
    if (humidityChart) {
        humidityChart.data.labels = timeLabels;
        humidityChart.data.datasets[0].data = humidityHistory;
        humidityChart.update('none');
    }
}

// ============ CLOCK & WEATHER ============
function updateTime() {
    const el = document.getElementById('real-time-clock');
    if (el) {
        el.textContent = new Date().toLocaleTimeString('vi-VN', { hour12: false });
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
        console.error('Weather error:', err);
    }
}

function mapWeatherCode(code) {
    const map = {
        0: "☀️ Clear sky",
        1: "🌤️ Mainly clear",
        2: "⛅ Partly cloudy",
        3: "☁️ Overcast",
        45: "🌫️ Foggy",
        48: "🌫️ Rime fog",
        51: "🌧️ Light drizzle",
        61: "🌧️ Light rain",
        63: "🌧️ Moderate rain",
        65: "🌧️ Heavy rain",
        80: "🌦️ Rain showers",
        95: "⛈️ Thunderstorm"
    };
    return map[code] || "Unknown";
}

// ============ TOAST NOTIFICATION ============
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 12px 24px;
        background: ${type === 'success' ? '#00ff88' : type === 'error' ? '#ff4757' : '#00d9ff'};
        color: #000;
        border-radius: 8px;
        font-weight: 600;
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', () => {
    console.log('🌱 Smart Garden Dashboard loaded');

    initializeCharts();
    updateSensorData();
    fetchWeather();
    updateTime();
    syncDeviceStatus();

    // Start periodic updates
    setInterval(updateSensorData, REFRESH_INTERVAL);
    setInterval(updateTime, 1000);
    setInterval(fetchWeather, 10 * 60 * 1000);
    setInterval(syncDeviceStatus, 10000);
});

// Add toast animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);
