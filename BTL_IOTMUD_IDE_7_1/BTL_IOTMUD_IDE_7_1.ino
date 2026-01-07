#include <ArduinoJson.h>
#include <DHT.h>
#include <ESP32Servo.h>
#include <PubSubClient.h> // Cần cài thư viện này
#include <WiFi.h>

// ===================== CẤU HÌNH ĐỊNH DANH =====================
const char *deviceID = "ESP32_P1";
const char *devicePass = "12345678"; // Dùng làm User/Pass kết nối MQTT

// ===================== CẤU HÌNH MẠNG & MQTT ===================
const char *ssid = "iPhone";
const char *password = "nguyen123";

// IP của máy tính cài MQTT Broker (Mosquitto)
const char *mqtt_server = "172.20.10.5";
const int mqtt_port = 1883;

// Các Topic để giao tiếp
const char *topic_publish = "home/ESP32_P1/data";  // Gửi dữ liệu vào đây
const char *topic_subscribe = "home/ESP32_P1/cmd"; // Nhận lệnh từ đây

const int DOOR_OPEN_ANGLE = 90; // Góc khi cửa MỞ (Ví dụ 90 độ)
const int DOOR_CLOSE_ANGLE = 0;
// ===================== PHẦN CỨNG ==============================
#define DHTPIN 12
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

#define LIGHTPIN 13
#define LED_PIN 5
#define FAN_PIN 4
#define SERVO_PIN 1
#define SERVO_PIN_RELAY 6

Servo doorServo;
WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastMsg = 0; // Biến đếm thời gian gửi tin

// ===================== BIẾN TRẠNG THÁI THIẾT BỊ ================
int ledState = 0;  // 0 = OFF, 1 = ON
int fanState = 0;  // 0 = OFF, 1 = ON
int doorState = 0; // 0 = CLOSED, 1 = OPEN

// ===================== HÀM ĐIỀU KHIỂN ============
void controlFan(int state) {
  fanState = state; // Lưu trạng thái
  digitalWrite(FAN_PIN, state ? LOW : HIGH);
  Serial.print("FAN: ");
  Serial.println(state ? "ON" : "OFF");
}

void controlLED(int state) {
  ledState = state; // Lưu trạng thái
  digitalWrite(LED_PIN, state ? LOW : HIGH);
  Serial.print("LED: ");
  Serial.println(state ? "ON" : "OFF");
}

void controlServo(int state) {
  // state = 1: Mở cửa
  // state = 0: Đóng cửa
  doorState = state; // Lưu trạng thái
  digitalWrite(SERVO_PIN_RELAY, state ? LOW : HIGH);

  if (state == 1) {
    doorServo.write(DOOR_OPEN_ANGLE); // Quay ra góc mở
    Serial.println("DOOR: OPEN (Mo cua)");
  } else {
    doorServo.write(DOOR_CLOSE_ANGLE); // Quay về góc đóng
    Serial.println("DOOR: CLOSED (Dong cua)");
  }
}
// void controlServo(int angle) {
//   if (angle < 0) angle = 0;
//   if (angle > 180) angle = 180;
//   doorServo.write(angle);
//   Serial.print("DOOR: "); Serial.println(angle);
// }

// ===================== CALLBACK (NHẬN LỆNH TỪ SERVER) =========
// Hàm này TỰ ĐỘNG CHẠY khi có tin nhắn từ Server gửi đến topic /cmd
void callback(char *topic, byte *payload, unsigned int length) {
  Serial.print("Nhan lenh tu topic: ");
  Serial.println(topic);

  // Chuyển payload thành chuỗi String
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.println("Noi dung: " + message);

  // Phân tích JSON để điều khiển
  DynamicJsonDocument doc(200);
  DeserializationError error = deserializeJson(doc, message);

  if (!error) {
    if (doc.containsKey("led"))
      controlLED(doc["led"]);
    if (doc.containsKey("fan"))
      controlFan(doc["fan"]);
    if (doc.containsKey("door"))
      controlServo(doc["door"]);
  } else {
    Serial.println("Loi JSON!");
  }
}

// ===================== KẾT NỐI LẠI MQTT =======================
void reconnect() {
  // Lặp đến khi kết nối được
  while (!client.connected()) {
    Serial.print("Dang ket noi MQTT...");

    // Kết nối với ID và Password
    if (client.connect(deviceID, deviceID, devicePass)) {
      Serial.println("Thanh cong!");

      // Quan trọng: Kết nối xong phải Đăng ký (Subscribe) topic nhận lệnh ngay
      client.subscribe(topic_subscribe);
      Serial.println("Da dang ky nhan lenh");

      // Gửi yêu cầu đồng bộ trạng thái từ server
      String syncTopic = "home/" + String(deviceID) + "/sync_request";
      client.publish(syncTopic.c_str(), "sync");
      Serial.println("Da gui yeu cau dong bo trang thai!");

    } else {
      Serial.print("That bai, rc=");
      Serial.print(client.state());
      Serial.println(" thu lai sau 5s");
      delay(5000);
    }
  }
}

// ===================== SETUP ==================================
void setup() {
  Serial.begin(115200);

  // Setup phần cứng
  pinMode(LED_PIN, OUTPUT);
  pinMode(FAN_PIN, OUTPUT);
  pinMode(SERVO_PIN_RELAY, OUTPUT);
  pinMode(LIGHTPIN, INPUT);
  dht.begin();
  doorServo.attach(SERVO_PIN);
  digitalWrite(SERVO_PIN_RELAY, HIGH);

  // Kết nối WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected");

  // Cấu hình MQTT
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback); // Đăng ký hàm xử lý khi nhận tin
}

// ===================== LOOP ===================================
void loop() {
  // 1. Giữ kết nối MQTT
  if (!client.connected()) {
    reconnect();
  }
  client.loop(); // Hàm này bắt buộc để nhận tin nhắn realtime

  // 2. Gửi dữ liệu định kỳ (Không dùng delay để tránh block nhận lệnh)
  unsigned long now = millis();
  if (now - lastMsg > 5000) { // Mỗi 5 giây gửi 1 lần
    lastMsg = now;

    // Đọc cảm biến
    float h = dht.readHumidity();
    float t = dht.readTemperature();
    int lightVal = digitalRead(LIGHTPIN) == LOW ? 100 : 0;

    if (isnan(h) || isnan(t)) {
      Serial.println("Loi doc DHT!");
      return;
    }

    // Đóng gói JSON với cả sensor data và trạng thái thiết bị
    String json = "{";
    json += "\"id\":\"" + String(deviceID) + "\",";
    json += "\"temp\":" + String(t) + ",";
    json += "\"hum\":" + String(h) + ",";
    json += "\"light\":" + String(lightVal) + ",";
    // Thêm trạng thái thiết bị để đồng bộ với web
    json += "\"ledState\":" + String(ledState) + ",";
    json += "\"fanState\":" + String(fanState) + ",";
    json += "\"doorState\":" + String(doorState);
    json += "}";

    // Gửi (Publish)
    Serial.print("Gui tin: ");
    Serial.println(json);
    client.publish(topic_publish, json.c_str());
  }
}