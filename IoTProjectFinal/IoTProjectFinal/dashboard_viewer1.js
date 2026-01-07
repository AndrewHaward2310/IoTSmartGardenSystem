// ==============================
// IoT Smart Garden - Viewer Dashboard JS
// ==============================
// View-only mode - no device control

const API_BASE = '/api';
const REFRESH_INTERVAL = 3000;

const tempHistory = [];
const humidityHistory = [];
const timeLabels = [];
const MAX_DATA_POINTS = 15;

async function fetchSensorData() {
    try {
        const res = await fetch(`${API_BASE}/sensors`);
        const result = await res.json();
        return result.success ? result.data : null;
    } catch (err) {
        console.error('Fetch Error:', err);
        return null;
    }
}

async function getSensorData() {
    const now = new Date();
    const currentTime = now.toLocaleTimeString();

    const data = await fetchSensorData();

    let temp, humidity, lightVal;

    if (data) {
        temp = parseFloat(data.temp).toFixed(1);
        humidity = parseInt(data.hum);
        lightVal = parseInt(data.light);
    } else {
        temp = (Math.random() * 5 + 20).toFixed(1);
        humidity = Math.floor(Math.random() * 20 + 60);
        lightVal = Math.random() > 0.5 ? 100 : 0;
    }

    const tempEl = document.getElementById('temp-value');
    const humEl = document.getElementById('humidity-value');

    if (tempEl) tempEl.textContent = temp;
    if (humEl) humEl.textContent = humidity;

    updateLightStatus(lightVal > 50);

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
            scales: { y: { beginAtZero: true } }
        }
    });
}

const tempChartCtx = document.getElementById('tempChart')?.getContext('2d');
const humidityChartCtx = document.getElementById('humidityChart')?.getContext('2d');
let tempChart, humidityChart;

function initializeCharts() {
    if (tempChartCtx) {
        tempChart = createChart(tempChartCtx, 'Temperature (°C)', tempHistory, '#e74c3c');
    }
    if (humidityChartCtx) {
        humidityChart = createChart(humidityChartCtx, 'Humidity (%)', humidityHistory, '#3498db');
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

function updateTime() {
    const el = document.getElementById('real-time-clock');
    if (el) el.textContent = new Date().toLocaleTimeString();
}

async function fetchWeather() {
    try {
        const res = await fetch(
            "https://api.open-meteo.com/v1/forecast?latitude=21.0285&longitude=105.8542&current_weather=true"
        );
        if (!res.ok) throw new Error("Weather API error");
        const data = await res.json();

        const tempEl = document.querySelector('.weather-temp');
        const condEl = document.querySelector('.weather-condition');

        if (tempEl) tempEl.textContent = `${data.current_weather.temperature} °C`;
        if (condEl) condEl.textContent = mapWeatherCode(data.current_weather.weathercode);
    } catch (err) {
        console.error(err);
    }
}

function mapWeatherCode(code) {
    const map = {
        0: "Trời quang", 1: "Ít mây", 2: "Mây rải rác", 3: "Nhiều mây",
        45: "Sương mù", 61: "Mưa nhỏ", 63: "Mưa vừa", 65: "Mưa lớn"
    };
    return map[code] || "Không xác định";
}

document.addEventListener("DOMContentLoaded", () => {
    const dashboardToggle = document.getElementById("dashboardToggle");
    const dashboardMenu = document.getElementById("dashboardMenu");
    const arrow = dashboardToggle?.querySelector(".arrow");

    if (dashboardToggle && dashboardMenu && arrow) {
        arrow.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            dashboardMenu.classList.toggle("show");
            arrow.style.transform = dashboardMenu.classList.contains("show") ? "rotate(180deg)" : "rotate(0deg)";
        });
    }
});

document.addEventListener('DOMContentLoaded', () => {
    console.log('🌱 Viewer Dashboard loaded (Read-only)');
    initializeCharts();
    getSensorData();
    fetchWeather();
    updateTime();

    setInterval(getSensorData, REFRESH_INTERVAL);
    setInterval(updateTime, 1000);
    setInterval(fetchWeather, 10 * 60 * 1000);
});
