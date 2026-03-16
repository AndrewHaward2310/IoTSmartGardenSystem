// ==============================
// IoT Smart Garden - Garden Management
// ==============================
// CRUD operations for gardens

const API_BASE = '/api';

let gardens = [];
let editingId = null;

// ============ LOAD GARDENS ============
async function loadGardens() {
    try {
        const res = await fetch(`${API_BASE}/gardens`);
        const result = await res.json();

        if (result.success) {
            gardens = result.gardens || [];
            renderGardens();
        } else {
            showToast('Failed to load gardens', 'error');
        }
    } catch (err) {
        console.error('Load gardens error:', err);
        // Show demo data if API fails
        gardens = getDemoGardens();
        renderGardens();
    }
}

function getDemoGardens() {
    return [
        {
            id: 'demo-1',
            name: 'Vườn Sân Thượng',
            location: 'Tầng 3',
            description: 'Vườn cây xanh trên sân thượng với hệ thống tưới tự động',
            status: 'active',
            created_at: new Date().toISOString()
        },
        {
            id: 'demo-2',
            name: 'Vườn Ban Công',
            location: 'Tầng 2',
            description: 'Vườn rau sạch nhỏ trên ban công',
            status: 'pending',
            created_at: new Date().toISOString()
        }
    ];
}

// ============ RENDER GARDENS ============
function renderGardens(filteredGardens = null) {
    const grid = document.getElementById('gardensGrid');
    const data = filteredGardens || gardens;

    if (data.length === 0) {
        grid.innerHTML = `
            <div class="garden-card" style="grid-column: 1/-1; text-align: center; padding: 60px;">
                <div class="card-icon" style="font-size: 4em; margin-bottom: 20px;">🌿</div>
                <h3 style="color: var(--text-secondary);">No gardens yet</h3>
                <p style="color: var(--text-muted); margin-bottom: 20px;">Create your first garden to get started</p>
                <button class="btn btn-primary" onclick="openCreateModal()">
                    <i class="fas fa-plus"></i> Create Garden
                </button>
            </div>
        `;
        return;
    }

    grid.innerHTML = data.map(garden => `
        <div class="garden-card" data-id="${garden.id}">
            <div class="garden-card-header">
                <span class="icon">🌱</span>
                <h3>${escapeHtml(garden.name)}</h3>
            </div>
            
            <div class="garden-card-info">
                <p><i class="fas fa-map-marker-alt"></i> ${escapeHtml(garden.location || 'No location')}</p>
                <p><i class="fas fa-info-circle"></i> ${escapeHtml(garden.description || 'No description')}</p>
                <p><i class="fas fa-calendar"></i> ${formatDate(garden.created_at)}</p>
            </div>
            
            <span class="garden-card-status ${garden.status}">
                ${garden.status === 'active' ? '✅ Active' : garden.status === 'pending' ? '⏳ Pending' : '⛔ Inactive'}
            </span>
            
            <div class="garden-card-actions">
                <button class="btn btn-primary" onclick="viewGarden('${garden.id}')" style="flex: 2;">
                    <i class="fas fa-eye"></i> View
                </button>
                <button class="btn" onclick="openEditModal('${garden.id}')" 
                    style="background: var(--accent-orange); color: #000;">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-delete" onclick="openDeleteModal('${garden.id}', '${escapeHtml(garden.name)}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// ============ FILTER GARDENS ============
function filterGardens() {
    const searchText = document.getElementById('searchInput').value.toLowerCase();

    if (!searchText) {
        renderGardens();
        return;
    }

    const filtered = gardens.filter(g =>
        g.name.toLowerCase().includes(searchText) ||
        (g.location && g.location.toLowerCase().includes(searchText)) ||
        (g.description && g.description.toLowerCase().includes(searchText))
    );

    renderGardens(filtered);
}

// ============ CREATE GARDEN ============
function openCreateModal() {
    editingId = null;
    document.getElementById('modalTitle').textContent = '➕ Create New Garden';
    document.getElementById('gardenForm').reset();
    document.getElementById('gardenModal').classList.add('show');
}

// ============ EDIT GARDEN ============
function openEditModal(id) {
    const garden = gardens.find(g => g.id === id);
    if (!garden) return;

    editingId = id;
    document.getElementById('modalTitle').textContent = '✏️ Edit Garden';
    document.getElementById('gardenId').value = id;
    document.getElementById('gardenName').value = garden.name;
    document.getElementById('gardenLocation').value = garden.location || '';
    document.getElementById('gardenDescription').value = garden.description || '';

    document.getElementById('gardenModal').classList.add('show');
}

function closeModal() {
    document.getElementById('gardenModal').classList.remove('show');
    editingId = null;
}

// ============ SUBMIT GARDEN (Create/Update) ============
async function submitGarden(event) {
    event.preventDefault();

    const name = document.getElementById('gardenName').value.trim();
    const location = document.getElementById('gardenLocation').value.trim();
    const description = document.getElementById('gardenDescription').value.trim();

    if (!name) {
        showToast('Garden name is required', 'error');
        return;
    }

    const data = { name, location, description };

    try {
        let res;

        if (editingId) {
            // Update existing garden
            res = await fetch(`${API_BASE}/gardens/${editingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } else {
            // Create new garden
            res = await fetch(`${API_BASE}/gardens`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        }

        const result = await res.json();

        if (result.success) {
            showToast(editingId ? 'Garden updated!' : 'Garden created!', 'success');
            closeModal();
            loadGardens(); // Reload list
        } else {
            showToast(result.message || 'Operation failed', 'error');
        }
    } catch (err) {
        console.error('Submit error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ DELETE GARDEN ============
function openDeleteModal(id, name) {
    document.getElementById('deleteGardenId').value = id;
    document.getElementById('deleteGardenName').textContent = name;
    document.getElementById('deleteModal').classList.add('show');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('show');
}

async function confirmDelete() {
    const id = document.getElementById('deleteGardenId').value;

    try {
        const res = await fetch(`${API_BASE}/gardens/${id}`, {
            method: 'DELETE'
        });

        const result = await res.json();

        if (result.success) {
            showToast('Garden deleted!', 'success');
            closeDeleteModal();
            loadGardens();
        } else {
            showToast(result.message || 'Delete failed', 'error');
        }
    } catch (err) {
        console.error('Delete error:', err);
        showToast('Connection error', 'error');
    }
}

// ============ VIEW GARDEN ============
function viewGarden(id) {
    // Navigate to dashboard with this garden selected
    localStorage.setItem('selectedGarden', id);
    window.location.href = 'dashboard_admin1.html';
}

// ============ UTILITIES ============
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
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
    console.log('🌿 Garden Management loaded');
    loadGardens();
});

// Close modal on overlay click
document.getElementById('gardenModal').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        closeModal();
    }
});

document.getElementById('deleteModal').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        closeDeleteModal();
    }
});

// Add animations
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
