// App.js
/**
/**
 * [ENTRY POINT] Điểm khởi chạy ứng dụng.
 * - Cấu hình: Theme (Màu chủ đạo), AuthProvider (Context), NavigationContainer.
 */
import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider, MD3LightTheme } from 'react-native-paper'; // Theme mới
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';

// Cấu hình màu sắc chủ đạo cho App (Xanh lá - Smart Garden)
const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#2E7D32', // Xanh lá đậm
    secondary: '#558B2F', // Xanh lá nhạt
    background: '#F1F8E9',
  },
};

export default function App() {
  return (
    <AuthProvider>
      <PaperProvider theme={theme}>
        <NavigationContainer>
          <StatusBar backgroundColor="#2E7D32" barStyle="light-content" />
          <AppNavigator />
        </NavigationContainer>
      </PaperProvider>
    </AuthProvider>
  );
}