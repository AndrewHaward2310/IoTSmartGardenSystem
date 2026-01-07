// src/navigation/AppNavigator.js
/**
 * [NAVIGATION ROOT] Bộ điều hướng tổng.
 * - Logic: Kiểm tra `userRole`.
 * + Nếu null: Chuyển hướng sang Login/Register Stack.
 * + Nếu có quyền: Chuyển hướng sang MainTabNavigator.
 */
import React, { useContext } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthContext } from '../context/AuthContext';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import MainTabNavigator from './MainTabNavigator';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { userRole } = useContext(AuthContext);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {userRole === null ? (
        // Nếu chưa đăng nhập (userRole là null) -> Hiện bộ Login/Register
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : (
        // Nếu đã đăng nhập (userRole có giá trị) -> Vào thẳng Main App
        // Ở đây chúng ta truyền role vào MainTab để các màn hình con sử dụng
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;