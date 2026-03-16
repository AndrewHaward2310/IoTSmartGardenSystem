// src/screens/AccountScreen.js
/**
 * [PROFILE & ADMIN PANEL] Thông tin cá nhân và Quản trị hệ thống.
 * - Logic Admin: Nếu là Admin, hiển thị thêm danh sách User cần duyệt và cấp quyền (Set Role).
 * - Backend Note: Cần các API quản trị user (Approve, Delete, Update Role).
 */
import React, { useContext, useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Avatar, Button, IconButton, useTheme, Divider, Portal, Dialog, List, RadioButton } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';

export default function AccountScreen() {
  const { userRole, userInfo, logout, allUsers, updateUserRole, deleteUser } = useContext(AuthContext);
  const theme = useTheme();

  // State quản lý Admin Dialog
  const [roleDialogVisible, setRoleDialogVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [tempRole, setTempRole] = useState('viewer');

  const openRoleDialog = (user) => {
      setSelectedUser(user);
      setTempRole(user.role);
      setRoleDialogVisible(true);
  };

  const handleUpdateRole = () => {
      if(selectedUser) {
          updateUserRole(selectedUser.id, tempRole);
          setRoleDialogVisible(false);
          Alert.alert("Thành công", "Đã cập nhật quyền người dùng.");
      }
  };

  return (
    <View style={styles.container}>
      {/* Header Profile */}
      <View style={styles.header}>
        <Avatar.Text size={60} label={userInfo?.username?.charAt(0).toUpperCase()} style={{ backgroundColor: theme.colors.primary }} />
        <View style={{ marginLeft: 15 }}>
          <Text variant="titleLarge" style={{ fontWeight: 'bold' }}>{userInfo?.username}</Text>
          <Text variant="bodyMedium" style={{ color: 'gray' }}>Role: {userRole?.toUpperCase()}</Text>
        </View>
      </View>
      <Divider />

      <ScrollView style={{ flex: 1, padding: 15 }}>
        {/* Chỉ hiện phần quản lý nếu là Admin */}
        {userRole === 'admin' ? (
            <View>
                <Text variant="titleMedium" style={styles.sectionTitle}>QUẢN LÝ NGƯỜI DÙNG (ADMIN)</Text>
                {allUsers.filter(u => u.username !== 'admin').map(user => (
                    <List.Item
                        key={user.id}
                        title={user.username}
                        description={`Role: ${user.role} | ${user.status === 'pending' ? 'Chờ duyệt' : 'Đã duyệt'}`}
                        left={props => <List.Icon {...props} icon="account" />}
                        right={props => (
                            <View style={{ flexDirection: 'row' }}>
                                <IconButton icon="pencil" onPress={() => openRoleDialog(user)} />
                                <IconButton icon="delete" iconColor="red" onPress={() => deleteUser(user.id)} />
                            </View>
                        )}
                        style={styles.userItem}
                    />
                ))}
            </View>
        ) : (
            <View style={{alignItems: 'center', marginTop: 50}}>
                <Text style={{color: 'gray'}}>Bạn đang đăng nhập với tư cách {userRole}.</Text>
                <Text style={{color: 'gray'}}>Liên hệ Admin để thay đổi thông tin.</Text>
            </View>
        )}
      </ScrollView>

      <Button mode="contained-tonal" icon="logout" onPress={logout} style={styles.logoutBtn} textColor="red">
        Đăng Xuất
      </Button>

      {/* Dialog Sửa Role */}
      <Portal>
        <Dialog visible={roleDialogVisible} onDismiss={() => setRoleDialogVisible(false)}>
            <Dialog.Title>Cấp quyền cho {selectedUser?.username}</Dialog.Title>
            <Dialog.Content>
                <RadioButton.Group onValueChange={setTempRole} value={tempRole}>
                    <RadioButton.Item label="Admin" value="admin" />
                    <RadioButton.Item label="User (Chủ vườn)" value="user" />
                    <RadioButton.Item label="Viewer (Khách)" value="viewer" />
                </RadioButton.Group>
            </Dialog.Content>
            <Dialog.Actions>
                <Button onPress={() => setRoleDialogVisible(false)}>Hủy</Button>
                <Button onPress={handleUpdateRole}>Cập nhật</Button>
            </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, backgroundColor: 'white', marginTop: 30 },
  sectionTitle: { color: '#d32f2f', fontWeight: 'bold', marginBottom: 10 },
  userItem: { backgroundColor: 'white', marginBottom: 5, borderRadius: 8 },
  logoutBtn: { margin: 20, backgroundColor: '#ffebee' }
});