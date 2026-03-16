// src/context/AuthContext.js
/**
 * [CORE LOGIC] Quản lý State toàn cục (User, Garden, Notification).
 * - Giả lập Database: Users (phân quyền), Gardens (status: pending/active).
 * - Logic Notification: Định tuyến thông báo tới đúng Role (targetRole) hoặc User cụ thể.
 * - Logic Approval: Xử lý quy trình Admin duyệt User và duyệt Vườn.
 */
import React, { createContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [userRole, setUserRole] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // --- DỮ LIỆU ---
  const [selectedGardenId, setSelectedGardenId] = useState(null);

  // Mảng thông báo
  const [notifications, setNotifications] = useState([]);

  const [gardens, setGardens] = useState([
    { id: '1', name: 'Vườn Sân Thượng', location: 'Tầng 3', status: 'active', owner: 'admin' },
    { id: '2', name: 'Vườn Ban Công', location: 'Phòng Ngủ', status: 'active', owner: 'user1' },
  ]);

  const [allUsers, setAllUsers] = useState([
    { id: 1, username: 'admin', role: 'admin', status: 'approved' },
    { id: 2, username: 'user1', role: 'user', status: 'approved' },
    { id: 3, username: 'viewer1', role: 'viewer', status: 'approved' },
  ]);

  useEffect(() => {
    if (userRole && gardens.length > 0 && !selectedGardenId) {
      const firstActive = gardens.find(g => g.status === 'active');
      if (firstActive) setSelectedGardenId(firstActive.id);
    }
  }, [userRole, gardens]);

  // --- HÀM THÔNG BÁO THÔNG MINH (NÂNG CẤP) ---
  // targetRole: 'admin', 'user', 'viewer' hoặc 'all'
  // targetUsername: Gửi riêng cho 1 người (ví dụ báo vườn đã được duyệt)
  const addNotification = (title, body, targetRole = 'all', targetUsername = null) => {
    const newNoti = {
      id: Date.now(),
      title,
      body,
      read: false,
      time: new Date().toLocaleTimeString(),
      targetRole,      // Dành cho role nào?
      targetUsername   // Dành riêng cho ai?
    };
    setNotifications(prev => [newNoti, ...prev]);
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  // --- LOGIC AUTH ---
  const login = async (username, password) => {
    setIsLoading(true);
    try {
      // Import inline to avoid circular dependency
      const { AuthApi } = require('../services/api');

      console.log('🔐 Logging in:', username);
      const response = await AuthApi.login(username, password);

      if (response.data.success) {
        const userData = response.data.user || { username, role: response.data.role };
        setUserRole(userData.role || response.data.role || 'user');
        setUserInfo(userData);
        console.log('✅ Login success:', userData);
      } else {
        Alert.alert('Lỗi', response.data.message || 'Đăng nhập thất bại!');
      }
    } catch (error) {
      console.error('❌ Login error:', error.message);

      // Fallback to mock login for offline testing
      // Use same credentials as database: admin/admin123
      if (username === 'admin' && password === 'admin123') {
        setUserRole('admin');
        setUserInfo({ username: 'admin', id: 1, role: 'admin' });
        console.log('⚠️ Using offline mode (admin)');
      } else if (password === '123456') {
        // Generic user for testing
        setUserRole('user');
        setUserInfo({ username, id: 2, role: 'user' });
        console.log('⚠️ Using offline mode (user)');
      } else {
        Alert.alert('Lỗi', 'Sai tài khoản/mật khẩu hoặc không thể kết nối server.');
      }
    }
    setIsLoading(false);
  };

  const logout = () => {
    setUserRole(null);
    setUserInfo(null);
    setSelectedGardenId(null);
    // Không xóa notifications để demo việc admin thấy noti cũ
  };

  const register = (username, password) => {
    setAllUsers(prev => [...prev, { id: Date.now(), username, role: 'viewer', status: 'pending' }]);

    // LOGIC MỚI: Chỉ gửi thông báo cho Admin
    addNotification(`User mới: ${username}`, "Có tài khoản mới cần duyệt.", 'admin');
    return true;
  };

  // --- LOGIC VƯỜN ---
  const requestAddGarden = (name, location) => {
    const newId = Date.now().toString();
    const isAutoApprove = userRole === 'admin';

    const newGarden = {
      id: newId,
      name,
      location,
      status: isAutoApprove ? 'active' : 'pending',
      owner: userInfo.username
    };

    setGardens(prev => [...prev, newGarden]);

    if (!isAutoApprove) {
      // LOGIC MỚI: Chỉ gửi thông báo cho Admin
      addNotification("Yêu cầu thêm vườn", `${userInfo.username} muốn thêm vườn: ${name}`, 'admin');
      Alert.alert("Đã gửi yêu cầu", "Vui lòng chờ Admin duyệt vườn mới.");
    } else {
      setSelectedGardenId(newId);
    }
  };

  const approveGarden = (gardenId) => {
    // Tìm vườn để biết chủ sở hữu là ai
    const garden = gardens.find(g => g.id === gardenId);

    setGardens(prev => prev.map(g => g.id === gardenId ? { ...g, status: 'active' } : g));

    // LOGIC MỚI: Gửi thông báo riêng cho chủ vườn
    if (garden) {
      addNotification("Vườn đã duyệt", `Vườn "${garden.name}" của bạn đã được Admin chấp thuận.`, 'user', garden.owner);
    }
  };

  const deleteGarden = (id) => {
    setGardens(prev => prev.filter(g => g.id !== id));
    if (selectedGardenId === id) setSelectedGardenId(null);
  };

  // --- LOGIC QUẢN TRỊ USER ---
  const updateUserRole = (userId, newRole) => {
    setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole, status: 'approved' } : u));
  };
  const deleteUser = (id) => setAllUsers(prev => prev.filter(u => u.id !== id));

  return (
    <AuthContext.Provider value={{
      userRole, userInfo, isLoading, login, logout, register,
      allUsers, updateUserRole, deleteUser,
      gardens, selectedGardenId, setSelectedGardenId, requestAddGarden, approveGarden, deleteGarden,
      notifications, markAllRead, addNotification
    }}>
      {children}
    </AuthContext.Provider>
  );
};