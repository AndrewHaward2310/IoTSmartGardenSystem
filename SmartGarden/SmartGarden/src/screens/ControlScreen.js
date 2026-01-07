// src/screens/ControlScreen.js
/**
 * [CONTROL] Giao diện điều khiển thiết bị (LED, Quạt, Cửa).
 * - Logic phân quyền: Chỉ Admin/User được thao tác (Toggle). Viewer bị vô hiệu hóa (Disabled).
 * - Backend Note: Cần API POST để gửi lệnh điều khiển và GET để lấy trạng thái hiện tại.
 */
import React, { useState, useContext, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Switch, Card, Avatar, Chip, useTheme } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';

export default function ControlScreen() {
  const { userRole, selectedGardenId, gardens } = useContext(AuthContext);
  const theme = useTheme();

  // Tìm đối tượng vườn hiện tại dựa trên ID đang chọn
  const currentGarden = gardens.find(g => g.id === selectedGardenId);

  // State trạng thái thiết bị (Giả lập: Reset về tắt khi đổi vườn)
  const [devices, setDevices] = useState({
    fan: false,
    led: false,
    door: false
  });

  // Khi người dùng chọn vườn khác, reset trạng thái thiết bị (Demo)
  useEffect(() => {
    setDevices({ fan: false, led: false, door: false });
  }, [selectedGardenId]);

  const isReadOnly = userRole === 'viewer';

  const toggleDevice = async (device) => {
    // 1. Kiểm tra đã chọn vườn chưa
    if (!selectedGardenId) {
      Alert.alert("Chưa chọn vườn", "Vui lòng chọn một vườn ở trang Home để điều khiển.");
      return;
    }
    // 2. Kiểm tra quyền Viewer
    if (isReadOnly) {
      Alert.alert("Hạn chế quyền", "Tài khoản Viewer không được phép điều khiển thiết bị.");
      return;
    }

    // 3. Gọi API điều khiển thiết bị
    const newState = !devices[device];

    try {
      const { GardenApi } = require('../services/api');
      console.log(`🎮 Toggling ${device} to ${newState ? 'ON' : 'OFF'}`);

      await GardenApi.toggleDevice(device, newState, 'ESP32_P1');

      // Update local state after successful API call
      setDevices({ ...devices, [device]: newState });
      console.log(`✅ ${device} is now ${newState ? 'ON' : 'OFF'}`);

    } catch (error) {
      console.error(`❌ Control error: ${error.message}`);

      // Fallback: Update local state anyway for demo
      setDevices({ ...devices, [device]: newState });
      Alert.alert("Lưu ý", "Không thể kết nối ESP32. Đang dùng chế độ demo.");
    }
  };

  const DeviceItem = ({ name, icon, keyName, color }) => (
    <Card style={[styles.card, !selectedGardenId && { opacity: 0.6 }]}>
      <Card.Content style={styles.row}>
        <View style={styles.info}>
          <Avatar.Icon
            size={50}
            icon={icon}
            style={{ backgroundColor: devices[keyName] ? color : '#B0BEC5' }}
            color="white"
          />
          <View style={{ marginLeft: 15 }}>
            <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>{name}</Text>
            <Text variant="bodySmall" style={{ color: devices[keyName] ? color : 'gray' }}>
              {devices[keyName] ? (keyName === 'door' ? 'ĐANG MỞ' : 'ĐANG BẬT') : (keyName === 'door' ? 'ĐANG ĐÓNG' : 'ĐANG TẮT')}
            </Text>
          </View>
        </View>
        <Switch
          value={devices[keyName]}
          onValueChange={() => toggleDevice(keyName)}
          color={color}
          disabled={isReadOnly || !selectedGardenId} // Disable nếu là viewer HOẶC chưa chọn vườn
        />
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      {/* THANH TRẠNG THÁI VƯỜN */}
      <View style={styles.statusHeader}>
        <View>
          <Text variant="labelMedium" style={{ color: 'gray' }}>Đang điều khiển:</Text>
          <Text variant="titleMedium" style={{ fontWeight: 'bold', color: theme.colors.primary }}>
            {currentGarden ? currentGarden.name : "⚠️ Chưa chọn vườn"}
          </Text>
        </View>
        {isReadOnly && (
          <Chip icon="eye" style={{ backgroundColor: '#FFF3E0' }} textStyle={{ color: '#E65100' }}>
            Viewer
          </Chip>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Cảnh báo nếu chưa chọn vườn */}
        {!selectedGardenId && (
          <Card style={{ backgroundColor: '#FFEBEE', marginBottom: 20, borderColor: '#FFCDD2', borderWidth: 1 }}>
            <Card.Content>
              <Text style={{ color: '#D32F2F', textAlign: 'center', fontWeight: 'bold' }}>
                Vui lòng quay lại tab "Trang Chủ" để chọn vườn cần điều khiển.
              </Text>
            </Card.Content>
          </Card>
        )}

        <DeviceItem name="Đèn LED Chiếu Sáng" icon="lightbulb-on" keyName="led" color="#FBC02D" />
        <DeviceItem name="Quạt Thông Gió" icon="fan" keyName="fan" color="#039BE5" />
        <DeviceItem name="Cửa Ra Vào" icon={devices.door ? "door-open" : "door-closed"} keyName="door" color="#4CAF50" />

        {isReadOnly && selectedGardenId && (
          <Text style={styles.warningText}>
            * Bạn đang ở chế độ xem (Viewer). Liên hệ Admin để được cấp quyền điều khiển.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  statusHeader: {
    padding: 15,
    backgroundColor: 'white',
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5
  },
  scroll: { padding: 15 },
  card: { marginBottom: 15, borderRadius: 12, backgroundColor: 'white', elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  info: { flexDirection: 'row', alignItems: 'center' },
  warningText: { textAlign: 'center', color: '#7f8c8d', marginTop: 20, fontStyle: 'italic' }
});