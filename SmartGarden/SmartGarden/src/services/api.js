// src/services/api.js
/**
 * [API CONFIG] Cấu hình Axios Client cho IoT Smart Garden.
 * - BaseURL: Trỏ về server Backend
 * - Hỗ trợ cả Android emulator và device thật
 */
import axios from 'axios';
import { Platform } from 'react-native';

// Determine base URL based on platform
// YOUR COMPUTER'S WiFi IP: 172.20.10.5
const API_IP = '172.20.10.5'; // Change this to your computer's IP

const getBaseUrl = () => {
  if (__DEV__) {
    // Development mode
    if (Platform.OS === 'android') {
      // Android emulator uses 10.0.2.2, real device uses actual IP
      return `http://${API_IP}:3000/api`;
    } else if (Platform.OS === 'ios') {
      // iOS real device needs actual IP
      return `http://${API_IP}:3000/api`;
    } else if (Platform.OS === 'web') {
      // Web browser on same machine
      return 'http://localhost:3000/api';
    }
  }

  // Production
  return `http://${API_IP}:3000/api`;
};

const BASE_URL = getBaseUrl();

console.log('📡 API Base URL:', BASE_URL);

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Add auth token to requests
apiClient.interceptors.request.use(
  (config) => {
    // TODO: Get token from storage and add to headers
    // const token = await AsyncStorage.getItem('token');
    // if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle response errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized - redirect to login
      console.log('🔒 Unauthorized - please login again');
    }
    return Promise.reject(error);
  }
);

// ============ API METHODS ============

export const AuthApi = {
  login: (username, password, role) =>
    apiClient.post('/auth/login', { username, password, role }),

  register: (username, email, password) =>
    apiClient.post('/auth/register', { username, email, password }),

  getMe: () =>
    apiClient.get('/auth/me'),

  logout: () =>
    apiClient.post('/auth/logout'),
};

export const GardenApi = {
  // Lấy dữ liệu cảm biến realtime
  getSensors: (deviceId = 'ESP32_P1') =>
    apiClient.get('/sensors', { params: { device_id: deviceId } }),

  // Lấy lịch sử sensor
  getSensorHistory: (deviceId = 'ESP32_P1', hours = 24) =>
    apiClient.get('/sensors/history', { params: { device_id: deviceId, hours } }),

  // Lấy thống kê sensor
  getSensorStats: (deviceId = 'ESP32_P1', hours = 24) =>
    apiClient.get('/sensors/stats', { params: { device_id: deviceId, hours } }),

  // Lấy trạng thái thiết bị
  getDevices: () =>
    apiClient.get('/devices'),

  // Gửi lệnh bật/tắt thiết bị
  toggleDevice: (id, status, deviceId = 'ESP32_P1') =>
    apiClient.post('/devices/control', { device_id: deviceId, id, status }),

  // Lấy danh sách vườn
  getGardens: () =>
    apiClient.get('/gardens'),

  // Tạo vườn mới
  createGarden: (name, location, description) =>
    apiClient.post('/gardens', { name, location, description }),

  // Duyệt vườn (Admin)
  approveGarden: (gardenId) =>
    apiClient.put(`/gardens/${gardenId}/approve`),

  // Xóa vườn
  deleteGarden: (gardenId) =>
    apiClient.delete(`/gardens/${gardenId}`),
};

export default { AuthApi, GardenApi, apiClient };