// src/screens/LoginScreen.js
import React, { useState, useContext } from 'react';

// DÒNG NÀY QUAN TRỌNG: Phải có đủ KeyboardAvoidingView, Platform, ScrollView...
import { View, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

// Import giao diện từ Paper
import { TextInput, Button, Text, useTheme } from 'react-native-paper';

// Import Context
import { AuthContext } from '../context/AuthContext';

export default function LoginScreen({ navigation }) {
  const { login, isLoading } = useContext(AuthContext);
  const theme = useTheme();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = () => {
    login(username, password);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.logoContainer}>
          {/* Đảm bảo bạn có file ảnh này, nếu không hãy tạm comment lại */}
          <Image
            source={require('../assets/images/logo1.jpg')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.primary }]}>
          VƯỜN THÔNG MINH
        </Text>
        <Text style={styles.subtitle}>Đăng nhập hệ thống IoT</Text>

        <View style={styles.form}>
          <TextInput
            label="Tài khoản"
            mode="outlined"
            value={username}
            onChangeText={setUsername}
            style={styles.input}
            left={<TextInput.Icon icon="account" />}
          />

          <TextInput
            label="Mật khẩu"
            mode="outlined"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            left={<TextInput.Icon icon="lock" />}
          />

          <Button
            mode="contained"
            onPress={handleLogin}
            loading={isLoading}
            contentStyle={{ paddingVertical: 6 }}
            style={styles.button}
          >
            ĐĂNG NHẬP
          </Button>

          <View style={styles.footer}>
             <Text style={{ color: '#666' }}>Chưa có tài khoản? </Text>
             <Button
                mode="text"
                compact
                onPress={() => navigation.navigate('Register')}
             >
                Đăng ký ngay
             </Button>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  logoContainer: { marginBottom: 20 },
  logo: { width: 120, height: 120 },
  title: { fontWeight: 'bold', textTransform: 'uppercase' },
  subtitle: { fontSize: 16, color: '#558B2F', marginBottom: 30 },
  form: { width: '100%' },
  input: { marginBottom: 15, backgroundColor: 'white' },
  button: { marginTop: 10, borderRadius: 8 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20 }
});