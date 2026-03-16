// src/navigation/MainTabNavigator.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// IMPORT ĐẦY ĐỦ CÁC COMPONENT (Đừng bỏ sót phần này)
import MainHeader from '../components/MainHeader';
import HomeScreen from '../screens/HomeScreen';
import ControlScreen from '../screens/ControlScreen';
import GardenScreen from '../screens/GardenScreen';
import AccountScreen from '../screens/AccountScreen';

const Tab = createBottomTabNavigator();

const MainTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        // Sử dụng Custom Header cho tất cả các Tab
        header: (props) => <MainHeader title={props.options.tabBarLabel || props.route.name} navigation={props.navigation} />,
        tabBarShowLabel: true,
        tabBarStyle: { height: 65, paddingBottom: 10, paddingTop: 10 },
        tabBarActiveTintColor: '#2E7D32',
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: "Trang Chủ",
          tabBarIcon: ({color, size}) => <MaterialCommunityIcons name="home-analytics" size={size} color={color}/>
        }}
      />

      <Tab.Screen
        name="Control"
        component={ControlScreen}
        options={{
          tabBarLabel: "Điều Khiển",
          tabBarIcon: ({color, size}) => <MaterialCommunityIcons name="console-network" size={size} color={color}/>
        }}
      />

      <Tab.Screen
        name="Garden"
        component={GardenScreen}
        options={{
          tabBarLabel: "Vườn",
          tabBarIcon: ({color, size}) => <MaterialCommunityIcons name="flower" size={size} color={color}/>
        }}
      />

      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{
          tabBarLabel: "Tài Khoản",
          tabBarIcon: ({color, size}) => <MaterialCommunityIcons name="account-cog" size={size} color={color}/>
        }}
      />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;