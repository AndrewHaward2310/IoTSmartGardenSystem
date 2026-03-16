// src/components/MainHeader.js
/**
 * [UI COMPONENT] Header chung cho toàn ứng dụng.
 * - Chức năng: Hiển thị tiêu đề và Chuông thông báo.
 * - Logic: Tự động lọc danh sách thông báo (`myNotifications`) dựa trên Role/User ID của người đang đăng nhập.
 */
import React, { useContext, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Appbar, Badge, Menu, Text, Divider, Modal, Portal, Button, useTheme } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';

export default function MainHeader({ title, navigation }) {
  const { notifications, markAllRead, userRole, userInfo } = useContext(AuthContext);
  const theme = useTheme();
  const [visible, setVisible] = useState(false);

  // --- BỘ LỌC THÔNG BÁO THÔNG MINH ---
  const myNotifications = notifications.filter(noti => {
    // 1. Nếu thông báo dành cho tất cả -> Lấy
    if (noti.targetRole === 'all') return true;

    // 2. Nếu thông báo dành riêng cho role của mình (ví dụ 'admin') -> Lấy
    if (noti.targetRole === userRole) return true;

    // 3. Nếu thông báo đích danh tên mình (ví dụ báo vườn của 'user1' đã duyệt) -> Lấy
    if (noti.targetUsername === userInfo?.username) return true;

    // Còn lại -> Ẩn
    return false;
  });

  const unreadCount = myNotifications.filter(n => !n.read).length;

  const showNotification = () => {
    setVisible(true);
    markAllRead();
  };

  return (
    <>
      <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
        <Appbar.Content title={title} titleStyle={{ color: 'white', fontWeight: 'bold' }} />

        <View>
          <Appbar.Action icon="bell" color="white" onPress={showNotification} />
          {unreadCount > 0 && (
            <Badge style={styles.badge} size={16}>{unreadCount}</Badge>
          )}
        </View>
      </Appbar.Header>

      {/* MODAL HIỂN THỊ */}
      <Portal>
        <Modal visible={visible} onDismiss={() => setVisible(false)} contentContainerStyle={styles.modal}>
            <Text variant="titleLarge" style={{marginBottom: 10, color: theme.colors.primary, fontWeight: 'bold'}}>
                Thông Báo ({myNotifications.length})
            </Text>
            <Divider />

            <FlatList
                data={myNotifications}
                keyExtractor={item => item.id.toString()}
                style={{ maxHeight: 300, marginTop: 10 }}
                ListEmptyComponent={<Text style={{textAlign:'center', marginTop:20, color:'gray'}}>Không có thông báo mới.</Text>}
                renderItem={({ item }) => (
                    <View style={styles.notiItem}>
                        <Text style={{fontWeight: 'bold'}}>{item.title}</Text>
                        <Text variant="bodyMedium">{item.body}</Text>
                        <Text variant="bodySmall" style={{color:'gray', textAlign:'right', marginTop: 5}}>{item.time}</Text>
                        <Divider style={{marginTop: 10}}/>
                    </View>
                )}
            />

            <Button mode="contained" onPress={() => setVisible(false)} style={{marginTop: 15}}>
                Đóng
            </Button>

            {/* Nếu là Admin và có thông báo -> Hiện nút tắt để đi duyệt nhanh */}
            {userRole === 'admin' && myNotifications.length > 0 && (
                 <Button mode="text" onPress={() => { setVisible(false); navigation.navigate('Account'); }}>
                    Đi đến trang Quản trị
                 </Button>
            )}
        </Modal>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  badge: { position: 'absolute', top: 5, right: 5, backgroundColor: 'red' },
  modal: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 10 },
  notiItem: { marginBottom: 10 }
});