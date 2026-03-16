// ==============================
// IoT Smart Garden - Notifications
// ==============================
// Displays system notifications and sensor alerts

const API_BASE = '/api';

let notifications = [];

// ============ FETCH NOTIFICATIONS ============
async function fetchNotifications() {
    try {
        // Fetch recent sensor data to generate alerts
        const res = await fetch(`${API_BASE}/sensors/history?device_id=ESP32_P1&hours=24&limit=100`);
        const result = await res.json();

        if (result.success && result.data && result.data.length > 0) {
            notifications = generateNotificationsFromData(result.data);
            // If no alerts generated, show demo
            if (notifications.length === 0) {
                notifications = getDemoNotifications();
            }
            renderNotifications();
        } else {
            // Use demo notifications when no real data
            notifications = getDemoNotifications();
            renderNotifications();
        }
    } catch (err) {
        console.error('Fetch notifications error:', err);
        notifications = getDemoNotifications();
        renderNotifications();
    }
}

// ============ GENERATE NOTIFICATIONS FROM SENSOR DATA ============
function generateNotificationsFromData(sensorData) {
    const alerts = [];
    const now = new Date();

    sensorData.forEach((item, index) => {
        const time = new Date(item.time);
        const minutesAgo = Math.floor((now - time) / (1000 * 60));

        // High temperature alert
        if (parseFloat(item.temp) > 35) {
            alerts.push({
                id: `temp-high-${index}`,
                type: 'alert',
                icon: '⚠️',
                title: 'High Temperature Alert',
                message: `Temperature exceeded 35°C (${item.temp}°C)`,
                time: minutesAgo,
                read: false
            });
        }

        // Low humidity alert
        if (parseInt(item.hum) < 30) {
            alerts.push({
                id: `hum-low-${index}`,
                type: 'alert',
                icon: '⚠️',
                title: 'Low Humidity Alert',
                message: `Humidity dropped below 30% (${item.hum}%)`,
                time: minutesAgo,
                read: false
            });
        }

        // High humidity alert
        if (parseInt(item.hum) > 80) {
            alerts.push({
                id: `hum-high-${index}`,
                type: 'info',
                icon: '💧',
                title: 'High Humidity',
                message: `Humidity is high (${item.hum}%)`,
                time: minutesAgo,
                read: false
            });
        }
    });

    // Add device online notification
    if (sensorData.length > 0) {
        alerts.unshift({
            id: 'device-online',
            type: 'success',
            icon: '✅',
            title: 'Device Online',
            message: 'ESP32_P1 is connected and sending data',
            time: 0,
            read: true
        });
    }

    // Limit to 20 most recent
    return alerts.slice(0, 20);
}

// ============ DEMO NOTIFICATIONS ============
function getDemoNotifications() {
    return [
        {
            id: 'demo-1',
            type: 'alert',
            icon: '⚠️',
            title: 'High Temperature Alert',
            message: 'Temperature exceeded 35°C in Garden 1',
            time: 5,
            read: false
        },
        {
            id: 'demo-2',
            type: 'info',
            icon: 'ℹ️',
            title: 'Device Online',
            message: 'ESP32_P1 connected successfully',
            time: 60,
            read: false
        },
        {
            id: 'demo-3',
            type: 'success',
            icon: '✅',
            title: 'Watering Complete',
            message: 'Auto-watering schedule completed for Garden 2',
            time: 180,
            read: true
        }
    ];
}

// ============ RENDER NOTIFICATIONS ============
function renderNotifications() {
    const container = document.getElementById('notificationsList');
    if (!container) return;

    if (notifications.length === 0) {
        container.innerHTML = `
            <div class="notification-card info" style="text-align: center;">
                <div class="notification-icon">📭</div>
                <div class="notification-content">
                    <h4>No notifications</h4>
                    <p>You're all caught up!</p>
                </div>
            </div>
        `;
        return;
    }

    container.innerHTML = notifications.map(notif => `
        <div class="notification-card ${notif.type} ${notif.read ? 'read' : ''}" data-id="${notif.id}">
            <div class="notification-icon">${notif.icon}</div>
            <div class="notification-content">
                <h4>${escapeHtml(notif.title)}</h4>
                <p>${escapeHtml(notif.message)}</p>
                <span class="notification-time">${formatTimeAgo(notif.time)}</span>
            </div>
            <button class="btn" onclick="dismissNotification(this)" style="background: transparent; color: var(--text-muted);">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');

    updateBadgeCount();
}

// ============ MARK ALL AS READ ============
function markAllRead() {
    notifications.forEach(n => n.read = true);
    renderNotifications();
    showToast('All notifications marked as read', 'success');
}

// ============ DISMISS NOTIFICATION ============
function dismissNotification(btn) {
    const card = btn.closest('.notification-card');
    const id = card.dataset.id;

    card.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => {
        notifications = notifications.filter(n => n.id !== id);
        card.remove();
        updateBadgeCount();
    }, 300);
}

// ============ UPDATE BADGE COUNT ============
function updateBadgeCount() {
    const unreadCount = notifications.filter(n => !n.read).length;
    const badge = document.getElementById('notificationBadge');
    if (badge) {
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? 'inline-block' : 'none';
    }
}

// ============ UTILITIES ============
function formatTimeAgo(minutes) {
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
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
    console.log('🔔 Notifications Page loaded');

    // Load notifications
    fetchNotifications();

    // Check admin access for Account menu
    const role = localStorage.getItem('userRole');
    if (role !== 'admin') {
        const accountMenu = document.getElementById('accountMenu');
        if (accountMenu) accountMenu.style.display = 'none';
    }

    // Refresh every 30 seconds
    setInterval(fetchNotifications, 30000);
});

// Add animation styles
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
    .notification-card.read {
        opacity: 0.6;
    }
`;
document.head.appendChild(style);
