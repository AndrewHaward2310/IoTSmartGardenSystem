document.addEventListener("DOMContentLoaded", () => {

  // ===== CLEAR SESSION ON LOGIN PAGE LOAD =====
  // This ensures a fresh state after logout
  localStorage.removeItem("userRole");
  localStorage.removeItem("userToken");
  localStorage.removeItem("selectedGarden");
  localStorage.removeItem("selectedDashboard");

  // ===== SWITCH FORM =====
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const showRegister = document.getElementById("showRegister");
  const showLogin = document.getElementById("showLogin");
  const formTitle = document.getElementById("formTitle");

  // Trạng thái ban đầu
  showLogin.style.display = "none";
  showRegister.style.display = "block";

  showRegister.addEventListener("click", () => {
    loginForm.style.display = "none";
    registerForm.style.display = "block";
    formTitle.innerText = "Đăng Ký Tài Khoản 🌱";

    showRegister.style.display = "none";
    showLogin.style.display = "block";
  });

  showLogin.addEventListener("click", () => {
    registerForm.style.display = "none";
    loginForm.style.display = "block";
    formTitle.innerText = "Đăng Nhập Dashboard 🌱";

    showLogin.style.display = "none";
    showRegister.style.display = "block";
  });

  // ===== LOGIN =====
  const loginMessage = document.getElementById("loginMessage");

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const role = document.getElementById('loginRole').value;
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, username, password })
      });

      const data = await res.json();

      if (!data.success) {
        loginMessage.innerText = data.message;
        return;
      }

      // Handle both new API format (data.user.role) and legacy format (data.role)
      const userRole = data.user?.role || data.role;
      const userToken = data.token;

      localStorage.setItem("userRole", userRole);
      if (userToken) {
        localStorage.setItem("userToken", userToken);
      }

      if (userRole === 'admin') {
        window.location.href = 'dashboard_admin1.html';
      } else if (userRole === 'user') {
        window.location.href = 'dashboard_user1.html';
      } else {
        window.location.href = 'dashboard_viewer1.html';
      }

    } catch {
      loginMessage.innerText = 'Không kết nối được server';
    }
  });

  // ===== REGISTER =====
  const registerMessage = document.getElementById("registerMessage");

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const role = document.getElementById("registerRole").value;
    const username = document.getElementById("registerUsername").value;
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
      registerMessage.innerText = "Mật khẩu không khớp";
      return;
    }

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, username, password })
      });

      const data = await res.json();

      if (!data.success) {
        registerMessage.innerText = data.message;
        return;
      }

      registerMessage.style.color = "#2ecc71";
      registerMessage.innerText = "Đăng ký thành công! Chờ Admin duyệt.";
      registerForm.reset();

    } catch {
      registerMessage.innerText = "Không kết nối được server";
    }
  });

});
