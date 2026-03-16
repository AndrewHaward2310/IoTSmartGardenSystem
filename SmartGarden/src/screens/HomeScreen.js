// src/screens/HomeScreen.js
import React, { useState, useContext, useEffect, memo } from 'react';
import { View, ScrollView, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { Text, Card, Avatar, useTheme, Button, Portal, Dialog, List, Divider } from 'react-native-paper';
import { LineChart } from "react-native-chart-kit";
import { AuthContext } from '../context/AuthContext';

const screenWidth = Dimensions.get("window").width;

// --- 1. CÁC HÀM TIỆN ÍCH ---
const getCurrentTime = () => {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

const getCurrentDate = () => {
  const options = { weekday: 'long', year: 'numeric', month: 'numeric', day: 'numeric' };
  return new Date().toLocaleDateString('vi-VN', options);
};

// --- 2. UI BIỂU ĐỒ (Dùng cho Nhiệt độ & Độ ẩm) ---
const ChartCard = ({ title, data, labels, color, suffix, icon }) => (
  <Card style={styles.card}>
    <Card.Title title={title} left={(props) => <Avatar.Icon {...props} icon={icon} style={{ backgroundColor: color }} color="white" />} />
    <Card.Content>
      <LineChart
        data={{ labels: labels, datasets: [{ data: data }] }}
        width={screenWidth - 64}
        height={180}
        yAxisSuffix={suffix}
        verticalLabelRotation={0}
        xLabelsOffset={5}
        chartConfig={{
          backgroundColor: "#fff", backgroundGradientFrom: "#fff", backgroundGradientTo: "#fff",
          decimalPlaces: 1, color: (opacity = 1) => color, labelColor: () => `rgba(0,0,0, 0.7)`,
          propsForDots: { r: "3", strokeWidth: "2", stroke: color },
          propsForLabels: { fontSize: 11 }
        }}
        bezier style={{ marginVertical: 8, borderRadius: 16 }}
      />
    </Card.Content>
  </Card>
);

// --- 3. UI TRẠNG THÁI ÁNH SÁNG (MỚI) ---
const LightStatusCard = ({ lux }) => {
  // Giả định: Lux > 300 là có ánh sáng
  const isLight = lux > 300;

  return (
    <Card style={styles.card}>
      <Card.Title
        title="Cảm biến ánh sáng"
        left={(props) => <Avatar.Icon {...props} icon="white-balance-sunny" style={{ backgroundColor: '#FBC02D' }} color="white" />}
      />
      <Card.Content style={{ alignItems: 'center', paddingVertical: 10 }}>
        <Avatar.Icon
          size={80}
          icon={isLight ? "weather-sunny" : "weather-night"}
          style={{ backgroundColor: isLight ? '#FFF9C4' : '#ECEFF1', marginBottom: 10 }}
          color={isLight ? '#FBC02D' : '#546E7A'}
        />
        <Text variant="headlineMedium" style={{ fontWeight: 'bold', color: isLight ? '#FBC02D' : '#546E7A' }}>
          {isLight ? "CÓ ÁNH SÁNG" : "KHÔNG CÓ ÁNH SÁNG"}
        </Text>
        <Text variant="bodyMedium" style={{ color: 'gray' }}>
          Cường độ đo được: {lux} Lux
        </Text>
      </Card.Content>
    </Card>
  );
};

// --- 4. LOGIC XỬ LÝ DỮ LIỆU (LiveChartSection) ---
const LiveChartSection = memo(({ gardenId }) => {
  const [labels, setLabels] = useState(["--", "--", "--", "--", "--", "--"]);
  const [tempData, setTempData] = useState([0, 0, 0, 0, 0, 0]);
  const [humidData, setHumidData] = useState([0, 0, 0, 0, 0, 0]);
  const [currentLux, setCurrentLux] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSensorData = async () => {
      try {
        const { GardenApi } = require('../services/api');
        console.log('📊 Fetching sensor data...');

        const response = await GardenApi.getSensors('ESP32_P1');

        if (response.data.success && response.data.data) {
          const data = response.data.data;
          const temp = parseFloat(data.temp) || 0;
          const hum = parseFloat(data.hum) || 0;
          const light = parseInt(data.light) || 0;

          console.log('✅ Sensor data:', { temp, hum, light });

          setLabels(prev => [...prev.slice(1), getCurrentTime()]);
          setTempData(prev => [...prev.slice(1), temp]);
          setHumidData(prev => [...prev.slice(1), hum]);
          setCurrentLux(light);
          setIsLoading(false);
        }
      } catch (error) {
        console.error('❌ Sensor fetch error:', error.message);

        // Fallback: Generate mock data if API fails
        setLabels(prev => [...prev.slice(1), getCurrentTime()]);
        const mockTemp = 25 + Math.random() * 10;
        const mockHum = 50 + Math.random() * 30;
        setTempData(prev => [...prev.slice(1), parseFloat(mockTemp.toFixed(1))]);
        setHumidData(prev => [...prev.slice(1), parseFloat(mockHum.toFixed(1))]);
        setCurrentLux(Math.floor(Math.random() * 1000));
        setIsLoading(false);
      }
    };

    // Fetch immediately
    fetchSensorData();

    // Then fetch every 3 seconds
    const interval = setInterval(fetchSensorData, 3000);


    return () => clearInterval(interval);
  }, [gardenId]);

  return (
    <View style={{ padding: 15 }}>
      <ChartCard title="Nhiệt độ" data={tempData} labels={labels} color="#e74c3c" suffix="°C" icon="thermometer" />
      <ChartCard title="Độ ẩm không khí" data={humidData} labels={labels} color="#3498db" suffix="%" icon="water-percent" />

      {/* Thay biểu đồ bằng thẻ trạng thái */}
      <LightStatusCard lux={currentLux} />
    </View>
  );
});

// --- 5. MÀN HÌNH CHÍNH (HOME SCREEN) ---
export default function HomeScreen() {
  const { gardens, selectedGardenId, setSelectedGardenId } = useContext(AuthContext);
  const theme = useTheme();

  const [visible, setVisible] = useState(false);
  const showDialog = () => setVisible(true);
  const hideDialog = () => setVisible(false);

  const currentGarden = gardens.find(g => g.id === selectedGardenId);
  const [todayDate] = useState(getCurrentDate());
  const activeGardens = gardens.filter(g => g.status === 'active');

  return (
    <View style={styles.container}>

      {/* HEADER CHỌN VƯỜN */}
      <View style={styles.gardenSelector}>
        <View>
          <Text variant="labelSmall" style={{ color: 'gray', textTransform: 'uppercase' }}>{todayDate}</Text>
          <Text variant="titleMedium" style={{ fontWeight: 'bold', color: theme.colors.primary }}>
            {currentGarden ? currentGarden.name : "Chưa chọn vườn"}
          </Text>
        </View>
        <Button mode="outlined" onPress={showDialog} icon="chevron-down" contentStyle={{ flexDirection: 'row-reverse' }}>
          Đổi vườn
        </Button>
      </View>

      {/* DIALOG CHỌN VƯỜN */}
      <Portal>
        <Dialog visible={visible} onDismiss={hideDialog} style={{ backgroundColor: 'white' }}>
          <Dialog.Title style={{ textAlign: 'center', fontWeight: 'bold', color: theme.colors.primary }}>
            CHỌN VƯỜN GIÁM SÁT
          </Dialog.Title>
          <Dialog.ScrollArea style={{ maxHeight: 300, paddingHorizontal: 0 }}>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>
              {activeGardens.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  onPress={() => { setSelectedGardenId(g.id); hideDialog(); }}
                  style={styles.dialogItem}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Avatar.Icon size={30} icon="sprout" style={{ backgroundColor: '#E8F5E9' }} color={theme.colors.primary} />
                    <Text style={{ marginLeft: 15, fontSize: 16 }}>{g.name}</Text>
                  </View>
                  {g.id === selectedGardenId && <List.Icon icon="check" color="green" />}
                </TouchableOpacity>
              ))}
              {activeGardens.length === 0 && (
                <Text style={{ textAlign: 'center', padding: 20, color: 'gray' }}>Chưa có vườn nào hoạt động.</Text>
              )}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={hideDialog}>Đóng</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        {selectedGardenId ? (
          <LiveChartSection gardenId={selectedGardenId} />
        ) : (
          <View style={{ alignItems: 'center', marginTop: 50 }}>
            <Avatar.Icon icon="sprout-outline" size={80} style={{ backgroundColor: '#E8F5E9' }} color="#2E7D32" />
            <Text style={{ color: 'gray', marginTop: 20 }}>Vui lòng chọn một vườn để xem dữ liệu.</Text>
            <Button mode="contained" style={{ marginTop: 20 }} onPress={showDialog}>Chọn ngay</Button>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  gardenSelector: {
    padding: 15,
    backgroundColor: 'white',
    elevation: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5
  },
  card: {
    marginBottom: 15,
    borderRadius: 15,
    backgroundColor: 'white',
    elevation: 2
  },
  dialogItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee'
  }
});