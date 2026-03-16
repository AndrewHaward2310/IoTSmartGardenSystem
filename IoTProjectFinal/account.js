// ==============================
// IoT Smart Garden - Account Management
// ==============================
// Admin-only page for managing users and pending approvals

const API_BASE = '/api';

let activeUsers = [];
let pendingUsers = [];
let pendingGardens = [];

// ============ FETCH USERS ============
async function fetchUsers() {
    try {
        const token = localStorage.getItem('userToken');
        const res = await fetch(`${API_BASE}/auth/users`, {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });

        const result = await res.json();

        if (result.success) {
            // Separate active and pending users
            activeUsers = result.users.filter(u => u.status === 'approved');
            pendingUsers = result.users.filter(u => u.status === 'pending');
            renderActiveUsers();
            renderPendingUsers();
        } else {
            showToast(result.message || 'Failed to load users', 'error');
        }
    } catch (err) {
        console.error('Fetch users error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ FETCH PENDING GARDENS ============
async function fetchPendingGardens() {
    try {
        const res = await fetch(`${API_BASE}/gardens?status=pending`);
        const result = await res.json();

        if (result.success) {
            pendingGardens = result.gardens || [];
            renderPendingGardens();
        }
    } catch (err) {
        console.error('Fetch pending gardens error:', err);
    }
}

// ============ RENDER ACTIVE USERS ============
function renderActiveUsers() {
    const tbody = document.getElementById('activeAccountsBody');
    if (!tbody) return;

    if (activeUsers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--text-muted);">No active accounts</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = activeUsers.map(user => `
        <tr>
            <td>${escapeHtml(user.username)}</td>
            <td>${escapeHtml(user.email || 'N/A')}</td>
            <td><span class="role-badge ${user.role}">${capitalizeFirst(user.role)}</span></td>
            <td>
                <button class="btn btn-delete" onclick="deleteAccount('${user.id}')" ${user.username === 'admin' ? 'disabled' : ''}>
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        </tr>
    `).join('');
}

// ============ RENDER PENDING USERS ============
function renderPendingUsers() {
    const tbody = document.getElementById('pendingAccountsBody');
    if (!tbody) return;

    if (pendingUsers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--text-muted);">No pending accounts</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = pendingUsers.map(user => `
        <tr>
            <td>${escapeHtml(user.username)}</td>
            <td>${escapeHtml(user.email || 'N/A')}</td>
            <td><span class="role-badge ${user.role}">${capitalizeFirst(user.role)}</span></td>
            <td class="action-buttons">
                <button class="btn btn-approve" onclick="approveUser('${user.id}')">
                    <i class="fas fa-check"></i> Approve
                </button>
                <button class="btn btn-delete" onclick="deleteAccount('${user.id}')">
                    <i class="fas fa-times"></i> Reject
                </button>
            </td>
        </tr>
    `).join('');
}

// ============ RENDER PENDING GARDENS ============
function renderPendingGardens() {
    const tbody = document.getElementById('pendingGardensBody');
    if (!tbody) return;

    if (pendingGardens.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--text-muted);">No pending gardens</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = pendingGardens.map(garden => `
        <tr>
            <td>${escapeHtml(garden.name)}</td>
            <td>${escapeHtml(garden.location || 'N/A')}</td>
            <td>${formatDate(garden.created_at)}</td>
            <td class="action-buttons">
                <button class="btn btn-approve" onclick="approveGarden('${garden.id}')">
                    <i class="fas fa-check"></i> Approve
                </button>
                <button class="btn btn-delete" onclick="rejectGarden('${garden.id}')">
                    <i class="fas fa-times"></i> Reject
                </button>
            </td>
        </tr>
    `).join('');
}

// ============ APPROVE USER ============
async function approveUser(userId) {
    try {
        const token = localStorage.getItem('userToken');
        const res = await fetch(`${API_BASE}/auth/users/${userId}/approve`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            }
        });

        const result = await res.json();

        if (result.success) {
            showToast('User approved successfully!', 'success');
            fetchUsers(); // Refresh list
        } else {
            showToast(result.message || 'Failed to approve user', 'error');
        }
    } catch (err) {
        console.error('Approve user error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ DELETE USER ============
async function deleteAccount(userId) {
    if (!confirm('Are you sure you want to delete this account?')) {
        return;
    }

    try {
        const token = localStorage.getItem('userToken');
        const res = await fetch(`${API_BASE}/auth/users/${userId}`, {
            method: 'DELETE',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });

        const result = await res.json();

        if (result.success) {
            showToast('Account deleted successfully!', 'success');
            fetchUsers(); // Refresh list
        } else {
            showToast(result.message || 'Failed to delete account', 'error');
        }
    } catch (err) {
        console.error('Delete user error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ APPROVE GARDEN ============
async function approveGarden(gardenId) {
    try {
        const res = await fetch(`${API_BASE}/gardens/${gardenId}/approve`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' }
        });

        const result = await res.json();

        if (result.success) {
            showToast('Garden approved successfully!', 'success');
            fetchPendingGardens(); // Refresh list
        } else {
            showToast(result.message || 'Failed to approve garden', 'error');
        }
    } catch (err) {
        console.error('Approve garden error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ REJECT GARDEN ============
async function rejectGarden(gardenId) {
    if (!confirm('Are you sure you want to reject this garden?')) {
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/gardens/${gardenId}`, {
            method: 'DELETE'
        });

        const result = await res.json();

        if (result.success) {
            showToast('Garden rejected!', 'success');
            fetchPendingGardens(); // Refresh list
        } else {
            showToast(result.message || 'Failed to reject garden', 'error');
        }
    } catch (err) {
        console.error('Reject garden error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ ADD NEW ACCOUNT ============
async function addAccount() {
    const role = document.getElementById('newRole').value;
    const username = document.getElementById('newUsername').value.trim();
    const email = document.getElementById('newEmail').value.trim();
    const password = document.getElementById('newPassword').value;

    if (!role || !username || !email || !password) {
        showToast('Please fill all fields', 'error');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, username, email, password })
        });

        const result = await res.json();

        if (result.success) {
            showToast('Account created! Auto-approving...', 'success');

            // Auto approve since admin is creating
            if (result.user && result.user.id) {
                await approveUser(result.user.id);
            }

            // Clear form
            document.getElementById('newRole').value = '';
            document.getElementById('newUsername').value = '';
            document.getElementById('newEmail').value = '';
            document.getElementById('newPassword').value = '';

            fetchUsers(); // Refresh list
        } else {
            showToast(result.message || 'Failed to create account', 'error');
        }
    } catch (err) {
        console.error('Add account error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ FILTER ACCOUNTS ============
function filterAccounts() {
    const search = document.getElementById('activeSearch').value.toLowerCase();
    const rows = document.querySelectorAll('#activeAccountsBody tr');

    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(search) ? '' : 'none';
    });
}

// ============ UTILITIES ============
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
}

function capitalizeFirst(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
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
    console.log('👤 Account Management loaded');

    // Check admin access
    const role = localStorage.getItem('userRole');
    if (role !== 'admin') {
        alert('Access denied. Admin only.');
        window.location.href = 'dashboard_admin1.html';
        return;
    }

    // Load data
    fetchUsers();
    fetchPendingGardens();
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
    .role-badge {
        padding: 4px 12px;
        border-radius: 12px;
        font-size: 0.85em;
        font-weight: 600;
        text-transform: capitalize;
    }
    .role-badge.admin { background: #ff4757; color: #fff; }
    .role-badge.user { background: #00d9ff; color: #000; }
    .role-badge.viewer { background: #ffa502; color: #000; }
    .btn-approve {
        background: #00ff88 !important;
        color: #000 !important;
    }
    .action-buttons {
        display: flex;
        gap: 8px;
    }
`;
document.head.appendChild(style);
