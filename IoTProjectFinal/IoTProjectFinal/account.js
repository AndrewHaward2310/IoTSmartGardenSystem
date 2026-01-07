// ===== ADMIN CHECK =====
const role = localStorage.getItem("role");
if (role !== "Admin") {
    alert("Access denied!");
    window.location.href = "login.html";
}

// ===== API BASE =====
const API_BASE = "http://localhost:3000/api/admin";

// ===== LOAD DATA =====
document.addEventListener("DOMContentLoaded", () => {
    const dashboardToggle = document.getElementById("dashboardToggle");
    const dashboardMenu = document.getElementById("dashboardMenu");
    const arrow = dashboardToggle?.querySelector(".arrow");

    if (!dashboardToggle || !dashboardMenu || !arrow) return;

    arrow.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();

        dashboardMenu.classList.toggle("show");
        arrow.style.transform = dashboardMenu.classList.contains("show")
            ? "rotate(180deg)"
            : "rotate(0deg)";
    });
    loadRegisterAccounts();
    loadLoginAccounts();
});

// ===== REGISTER DATABASE =====
async function loadRegisterAccounts() {
    const res = await fetch(`${API_BASE}/register`);
    const data = await res.json();

    const table = document.getElementById("register-table");
    table.innerHTML = "";

    data.forEach(acc => {
        table.innerHTML += `
            <tr>
                <td>${acc.username}</td>
                <td>${acc.email}</td>
                <td>${acc.role}</td>
                <td>
                    <button class="btn btn-approve"
                        onclick="approveAccount('${acc._id}')">
                        Approve
                    </button>
                    <button class="btn btn-delete"
                        onclick="deleteRegister('${acc._id}')">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    });
}

// ===== LOGIN DATABASE =====
async function loadLoginAccounts() {
    const res = await fetch(`${API_BASE}/login`);
    const data = await res.json();

    const table = document.getElementById("login-table");
    table.innerHTML = "";

    data.forEach(acc => {
        table.innerHTML += `
            <tr>
                <td>${acc.username}</td>
                <td>${acc.role}</td>
                <td>
                    <button class="btn btn-delete"
                        onclick="deleteLogin('${acc._id}')">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    });
}

// ===== APPROVE =====
async function approveAccount(id) {
    if (!confirm("Approve this account?")) return;

    await fetch(`${API_BASE}/approve/${id}`, { method: "POST" });

    loadRegisterAccounts();
    loadLoginAccounts();
}

// ===== DELETE =====
async function deleteRegister(id) {
    if (!confirm("Delete pending account?")) return;

    await fetch(`${API_BASE}/register/${id}`, { method: "DELETE" });
    loadRegisterAccounts();
}

async function deleteLogin(id) {
    if (!confirm("Delete account permanently?")) return;

    await fetch(`${API_BASE}/login/${id}`, { method: "DELETE" });
    loadLoginAccounts();
}
