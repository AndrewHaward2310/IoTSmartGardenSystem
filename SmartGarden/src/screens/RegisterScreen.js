// src/screens/RegisterScreen.js
import React, { useState, useContext } from 'react';
import { View, StyleSheet, Image, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Text, HelperText } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';

export default function RegisterScreen({ navigation }) {
  const { register } = useContext(AuthContext);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = () => {
    if (!username || !password) {
        Alert.alert("Thiếu thông tin", "Vui lòng nhập đủ tài khoản và mật khẩu");
        return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp!');
      return;
    }

    setLoading(true);
    // Giả lập gọi API đăng ký
    setTimeout(() => {
        const isSuccess = register(username, password);
        setLoading(false);

        if (isSuccess) {
            // YÊU CẦU 1: Hiện thông báo chờ duyệt và quay về Login
            Alert.alert(
                'Đăng ký thành công',
                'Tài khoản của bạn đã được tạo.\nVui lòng chờ Admin cấp quyền để đăng nhập.',
                [
                    { text: 'Đã hiểu', onPress: () => navigation.goBack() } // Quay về Login
                ]
            );
        }
    }, 1500);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Image source={require('../assets/images/logo2.jpg')} style={styles.logo} resizeMode="contain" />

      <Text variant="headlineMedium" style={styles.title}>ĐĂNG KÝ MỚI</Text>
      <Text style={styles.subtitle}>Hệ thống Vườn Thông Minh</Text>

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

        <TextInput
          label="Nhập lại mật khẩu"
          mode="outlined"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          style={styles.input}
          error={password !== confirmPassword && confirmPassword.length > 0}
          left={<TextInput.Icon icon="lock-check" />}
        />
        {password !== confirmPassword && confirmPassword.length > 0 && (
            <HelperText type="error">Mật khẩu không khớp!</HelperText>
        )}

        <Button
            mode="contained"
            onPress={handleRegister}
            loading={loading}
            style={styles.button}
            contentStyle={{ paddingVertical: 5 }}
        >
          GỬI YÊU CẦU
        </Button>

        <Button mode="text" onPress={() => navigation.goBack()} style={{ marginTop: 10 }}>
          Quay lại Đăng nhập
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  logo: { width: 100, height: 100, marginBottom: 20 },
  title: { fontWeight: 'bold', color: '#2E7D32' },
  subtitle: { color: '#558B2F', marginBottom: 30 },
  form: { width: '100%' },
  input: { marginBottom: 15, backgroundColor: 'white' },
  button: { marginTop: 10, borderRadius: 8 },
});