// src/screens/GardenScreen.js
/**
 * [MANAGEMENT] Quản lý danh sách Vườn.
 * - Logic: Hiển thị danh sách vườn Active và Pending.
 * - Workflow: User thêm vườn -> Status 'pending' -> Gửi noti cho Admin -> Admin duyệt -> Status 'active'.
 */
import React, { useContext, useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, Avatar, Card, IconButton, Button, FAB, useTheme, Portal, Dialog, TextInput, Chip, Banner } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';

export default function GardenScreen() {
  const { userRole, gardens, requestAddGarden, deleteGarden, approveGarden } = useContext(AuthContext); // Thay add bằng requestAdd
  const theme = useTheme();
  // ... state visible, name, loc giữ nguyên

  const [visible, setVisible] = useState(false);
  const [name, setName] = useState('');
  const [loc, setLoc] = useState('');

  const isReadOnly = userRole === 'viewer';
  const isAdmin = userRole === 'admin';

  const handleAdd = () => {
    if (!name.trim()) { Alert.alert("Lỗi", "Nhập tên vườn"); return; }
    requestAddGarden(name, loc || 'Chưa cập nhật'); // Gọi hàm Request
    setVisible(false); setName(''); setLoc('');
  };

  const renderItem = ({ item }) => {
    const isPending = item.status === 'pending';
    return (
        <Card style={[styles.card, isPending && { opacity: 0.7, backgroundColor: '#FFF8E1' }]}>
        <Card.Title
            title={item.name}
            titleStyle={isPending ? {color: 'orange'} : {}}
            subtitle={`${item.location} • ${isPending ? 'Đang chờ duyệt' : 'Hoạt động'}`}
            left={(props) => <Avatar.Icon {...props} icon={isPending ? "clock-outline" : "flower"} style={{ backgroundColor: isPending ? 'orange' : theme.colors.primary }} color="white" />}
            right={(props) => (
                <View style={{flexDirection: 'row'}}>
                    {/* Nếu là Admin và vườn đang Pending -> Hiện nút Duyệt */}
                    {isAdmin && isPending && (
                        <IconButton icon="check-bold" iconColor="green" onPress={() => approveGarden(item.id)} />
                    )}
                    {(!isReadOnly || isAdmin) && (
                        <IconButton {...props} icon="delete" iconColor="red" onPress={() => deleteGarden(item.id)} />
                    )}
                </View>
            )}
        />
        </Card>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={gardens} // Hiện tất cả vườn (cả active và pending)
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 15 }}
      />
      {!isReadOnly && (
        <FAB icon="plus" style={[styles.fab, { backgroundColor: theme.colors.secondary }]} label="Thêm Vườn" onPress={() => setVisible(true)} />
      )}
      {/* Dialog giữ nguyên */}
      <Portal>
        <Dialog visible={visible} onDismiss={() => setVisible(false)}>
          <Dialog.Title>Yêu cầu thêm vườn</Dialog.Title>
          <Dialog.Content>
            <TextInput label="Tên vườn" value={name} onChangeText={setName} mode="outlined" />
            <TextInput label="Vị trí" value={loc} onChangeText={setLoc} mode="outlined" style={{marginTop: 10}} />
            {!isAdmin && <Text style={{color: 'orange', marginTop: 10, fontSize: 12}}>* Yêu cầu sẽ cần Admin phê duyệt.</Text>}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setVisible(false)}>Hủy</Button>
            <Button onPress={handleAdd}>Gửi yêu cầu</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
// styles giữ nguyên
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  card: { marginBottom: 10, backgroundColor: 'white' },
  fab: { position: 'absolute', margin: 16, right: 0, bottom: 20 },
});