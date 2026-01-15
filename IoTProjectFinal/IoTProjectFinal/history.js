// ==============================
// IoT Smart Garden - History Data
// ==============================
// Displays sensor history with filtering, pagination, and export

const API_BASE = '/api';

let historyData = [];
let currentPage = 1;
let rowsPerPage = 15;
let filteredData = [];

// ============ FETCH HISTORY ============
async function fetchHistory() {
    try {
        const deviceId = document.getElementById('dashboardSelect').value || 'ESP32_P1';
        const startTime = document.getElementById('startTime').value;
        const endTime = document.getElementById('endTime').value;

        // Calculate hours based on date range
        let hours = 24; // Default 24 hours
        if (startTime && endTime) {
            const start = new Date(startTime);
            const end = new Date(endTime);
            hours = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60)));
        }

        const res = await fetch(`${API_BASE}/sensors/history?device_id=${deviceId}&hours=${hours}&limit=500`);
        const result = await res.json();

        if (result.success) {
            historyData = result.data || [];

            // Fallback to demo data if no real data
            if (historyData.length === 0) {
                historyData = getDemoHistory();
                showToast('Showing demo data (no real sensor data available)', 'info');
            }

            // Apply date filter if specified
            if (startTime && endTime) {
                const startDate = new Date(startTime);
                const endDate = new Date(endTime);
                filteredData = historyData.filter(item => {
                    const itemDate = new Date(item.time);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            } else {
                filteredData = [...historyData];
            }

            currentPage = 1;
            renderHistory();
            showToast(`Loaded ${filteredData.length} records`, 'success');
        } else {
            showToast(result.message || 'Failed to load history', 'error');
            // Fallback to demo
            historyData = getDemoHistory();
            filteredData = [...historyData];
            renderHistory();
        }
    } catch (err) {
        console.error('Fetch history error:', err);
        // Show demo data on error
        historyData = getDemoHistory();
        filteredData = [...historyData];
        renderHistory();
    }
}

// ============ DEMO DATA ============
function getDemoHistory() {
    const data = [];
    const now = new Date();
    for (let i = 0; i < 50; i++) {
        const time = new Date(now - i * 5 * 60 * 1000); // Every 5 minutes
        data.push({
            time: time.toISOString(),
            temp: (Math.random() * 10 + 22).toFixed(1),
            hum: Math.floor(Math.random() * 30 + 50),
            light: Math.random() > 0.5 ? 100 : 0
        });
    }
    return data;
}

// ============ RENDER HISTORY ============
function renderHistory() {
    const tbody = document.getElementById('historyBody');
    if (!tbody) return;

    if (filteredData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--text-muted);">No data available</td>
            </tr>
        `;
        updatePagination();
        return;
    }

    // Calculate pagination
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    const pageData = filteredData.slice(startIndex, endIndex);

    tbody.innerHTML = pageData.map((item, index) => `
        <tr>
            <td>${startIndex + index + 1}</td>
            <td>${formatDateTime(item.time)}</td>
            <td>
                <span class="sensor-badge temp">🌡️ ${item.temp}°C</span>
                <span class="sensor-badge hum">💧 ${item.hum}%</span>
                <span class="sensor-badge light">☀️ ${item.light > 50 ? 'ON' : 'OFF'}</span>
            </td>
            <td>
                <span class="temp-value">${item.temp}°C</span> / 
                <span class="hum-value">${item.hum}%</span> / 
                <span class="light-value">${item.light > 50 ? 'Light' : 'Dark'}</span>
            </td>
        </tr>
    `).join('');

    updatePagination();
}

// ============ PAGINATION ============
function updatePagination() {
    const totalPages = Math.max(1, Math.ceil(filteredData.length / rowsPerPage));
    const pageInfo = document.getElementById('pageInfo');
    if (pageInfo) {
        pageInfo.textContent = `Page ${currentPage} of ${totalPages} (${filteredData.length} records)`;
    }
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderHistory();
    }
}

function nextPage() {
    const totalPages = Math.ceil(filteredData.length / rowsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderHistory();
    }
}

function changeRowsPerPage() {
    rowsPerPage = parseInt(document.getElementById('rowsPerPage').value) || 15;
    currentPage = 1;
    renderHistory();
}

// ============ FILTER ============
function filterHistory() {
    fetchHistory();
}

// ============ EXPORT TO EXCEL ============
function exportToExcel() {
    if (filteredData.length === 0) {
        showToast('No data to export', 'error');
        return;
    }

    // Create CSV content
    const headers = ['ID', 'Timestamp', 'Temperature (°C)', 'Humidity (%)', 'Light Status'];
    const rows = filteredData.map((item, index) => [
        index + 1,
        formatDateTime(item.time),
        item.temp,
        item.hum,
        item.light > 50 ? 'ON' : 'OFF'
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `sensor_history_${formatDateForFile(new Date())}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${filteredData.length} records to CSV`, 'success');
}

// ============ UTILITIES ============
function formatDateTime(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function formatDateForFile(date) {
    return date.toISOString().split('T')[0];
}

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
    }, 2500);
}

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', () => {
    console.log('📜 History Page loaded');

    // Set default date range (last 24 hours)
    const now = new Date();
    const yesterday = new Date(now - 24 * 60 * 60 * 1000);

    const startInput = document.getElementById('startTime');
    const endInput = document.getElementById('endTime');

    // Use local time format for datetime-local input (not UTC)
    const formatLocalDateTime = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    if (startInput) startInput.value = formatLocalDateTime(yesterday);
    if (endInput) endInput.value = formatLocalDateTime(now);

    // Load data
    fetchHistory();

    // Check admin access for Account menu
    const role = localStorage.getItem('userRole');
    if (role !== 'admin') {
        const accountMenu = document.getElementById('accountMenu');
        if (accountMenu) accountMenu.style.display = 'none';
    }
});

// Add styles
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
    .sensor-badge {
        display: inline-block;
        padding: 4px 8px;
        margin: 2px;
        border-radius: 8px;
        font-size: 0.85em;
        background: rgba(255, 255, 255, 0.1);
    }
    .sensor-badge.temp { color: #ff6b6b; }
    .sensor-badge.hum { color: #00d9ff; }
    .sensor-badge.light { color: #ffd93d; }
    .temp-value { color: #ff6b6b; }
    .hum-value { color: #00d9ff; }
    .light-value { color: #ffd93d; }
`;
document.head.appendChild(style);
