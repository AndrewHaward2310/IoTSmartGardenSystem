// ==============================
// IoT Smart Garden - Admin Dashboard v3
// ==============================
// Device Controls: LED, FAN, PUMB (matching ESP32 .ino)
// Sensors: Temperature, Humidity, Light
// Features: Quick Actions, Auto Mode, Scheduling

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
    pumb: false // false = OFF, true = ON
};

// Auto mode state
let autoModeEnabled = false;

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

    // Determine new state - all devices use same logic now
    const newState = btn.classList.contains('off');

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
    const powerIndicator = document.querySelector(`.${device}-card .power-indicator`);

    if (!btn || !statusEl) return;

    // All devices use same ON/OFF logic now
    if (isOn) {
        btn.classList.remove('off');
        btn.classList.add('on');
        btn.textContent = 'Turn OFF';
        statusEl.textContent = 'Status: ON';
        if (powerIndicator) {
            powerIndicator.classList.remove('off');
            powerIndicator.classList.add('on');
        }
    } else {
        btn.classList.remove('on');
        btn.classList.add('off');
        btn.textContent = 'Turn ON';
        statusEl.textContent = 'Status: OFF';
        if (powerIndicator) {
            powerIndicator.classList.remove('on');
            powerIndicator.classList.add('off');
        }
    }
}

// ============ QUICK ACTIONS ============
async function toggleAllDevices(state) {
    showToast(`Turning all devices ${state ? 'ON' : 'OFF'}...`, 'info');

    const devices = ['led', 'fan', 'pumb'];
    for (const device of devices) {
        await sendDeviceCommand(device, state);
        updateDeviceUI(device, state);
        deviceStates[device] = state;
    }

    showToast(`All devices ${state ? 'ON' : 'OFF'}`, 'success');
}

function toggleAutoMode() {
    autoModeEnabled = !autoModeEnabled;
    const btn = document.getElementById('auto-mode-btn');

    if (btn) {
        if (autoModeEnabled) {
            btn.classList.add('active');
            showToast('Auto Mode: ON - Devices will respond to sensor data', 'success');
        } else {
            btn.classList.remove('active');
            showToast('Auto Mode: OFF', 'info');
        }
    }
}

function openScheduleModal() {
    showToast('Schedule feature coming soon!', 'info');
}

// Auto mode logic - runs during sensor updates
function checkAutoModeActions(temp, humidity, light) {
    if (!autoModeEnabled) return;

    // Auto fan: turn on if temp > 30°C
    if (temp > 30 && !deviceStates.fan) {
        sendDeviceCommand('fan', true);
        updateDeviceUI('fan', true);
        deviceStates.fan = true;
        showToast('Auto: Fan ON (High temp)', 'info');
    } else if (temp < 28 && deviceStates.fan && autoModeEnabled) {
        sendDeviceCommand('fan', false);
        updateDeviceUI('fan', false);
        deviceStates.fan = false;
        showToast('Auto: Fan OFF (Normal temp)', 'info');
    }

    // Auto LED: turn on if light sensor is OFF (dark)
    if (light < 50 && !deviceStates.led) {
        sendDeviceCommand('led', true);
        updateDeviceUI('led', true);
        deviceStates.led = true;
        showToast('Auto: LED ON (Dark detected)', 'info');
    } else if (light >= 50 && deviceStates.led && autoModeEnabled) {
        sendDeviceCommand('led', false);
        updateDeviceUI('led', false);
        deviceStates.led = false;
        showToast('Auto: LED OFF (Light detected)', 'info');
    }

    // Auto pump: turn on if humidity < 40%
    if (humidity < 40 && !deviceStates.pumb) {
        sendDeviceCommand('pumb', true);
        updateDeviceUI('pumb', true);
        deviceStates.pumb = true;
        showToast('Auto: Pump ON (Low humidity)', 'info');
    } else if (humidity > 60 && deviceStates.pumb && autoModeEnabled) {
        sendDeviceCommand('pumb', false);
        updateDeviceUI('pumb', false);
        deviceStates.pumb = false;
        showToast('Auto: Pump OFF (Good humidity)', 'info');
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

    // Check auto mode actions based on sensor data
    checkAutoModeActions(parseFloat(temp), humidity, lightVal);

    // Update connection status
    updateConnectionStatus(!!data);
}

// Update device connection status
function updateConnectionStatus(isOnline) {
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.getElementById('connection-status');

    if (statusDot && statusText) {
        if (isOnline) {
            statusDot.classList.remove('offline');
            statusDot.classList.add('online');
            statusText.textContent = 'ESP32 Connected';
        } else {
            statusDot.classList.remove('online');
            statusDot.classList.add('offline');
            statusText.textContent = 'ESP32 Offline';
        }
    }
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
    if (device.pumb !== undefined) {
        deviceStates.pumb = !!device.pumb;
        updateDeviceUI('pumb', !!device.pumb);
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

function updateDate() {
    const el = document.getElementById('current-date');
    if (el) {
        const options = { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' };
        el.textContent = new Date().toLocaleDateString('vi-VN', options);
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
    console.log('🌱 Smart Garden Dashboard v3 loaded');

    initializeCharts();
    updateSensorData();
    fetchWeather();
    updateTime();
    updateDate();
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
