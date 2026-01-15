#include <ArduinoJson.h>
#include <DHT.h>
#include <PubSubClient.h>
#include <WiFi.h>

// ===================== CẤU HÌNH =====================
const char *deviceID = "ESP32_P1";
const char *devicePass = "12345678";
const char *ssid = "iPhone";
const char *password = "nguyen123";
const char *mqtt_server = "172.20.10.5";
const int mqtt_port = 1883;

const char *topic_publish = "home/ESP32_P1/data";
const char *topic_subscribe = "home/ESP32_P1/cmd";

// ===================== PHẦN CỨNG =====================
#define DHTPIN 12
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

#define LIGHTPIN 13
#define LED_PIN 5
#define FAN_PIN 4

// CHÂN SERVO VÀ RELAY
#define SERVO_PIN 18
#define SERVO_PIN_RELAY 6

// THÔNG SỐ KỸ THUẬT PWM
const int pwmFreq = 50; // Tần số 50Hz (Chuẩn Servo)
const int pwmRes = 14;  // Độ phân giải 14 bit

// Giá trị xung cho góc 0 và 180 (Đã tính toán chuẩn cho ESP32)
// Với 14-bit (16384) và 50Hz (20ms):
// - 0.5ms = 410, 1ms = 820, 1.5ms = 1229, 2ms = 1638, 2.5ms = 2048
// SG90 thường hoạt động từ 0.5ms - 2.5ms
const int PWM_MIN = 820;  // ~1ms = 0 độ (thử nghiệm)
const int PWM_MAX = 1638; // ~2ms = 180 độ (thử nghiệm)

WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastMsg = 0;
int ledState = 0;
int fanState = 0;
int doorState = 0;

// ===================== HÀM ĐIỀU KHIỂN NATIVE (Update v3.0)
// =====================

void writeServo(int angle) {
  // Giới hạn góc an toàn
  if (angle < 0)
    angle = 0;
  if (angle > 180)
    angle = 180;

  // Biến đổi góc sang độ rộng xung
  int duty = map(angle, 0, 180, PWM_MIN, PWM_MAX);

  // DEBUG: In ra giá trị duty để kiểm tra
  Serial.print("writeServo: angle=");
  Serial.print(angle);
  Serial.print(", duty=");
  Serial.println(duty);

  // UPDATE V3.0: ledcWrite giờ nhận tham số là (PIN, DUTY)
  // Không còn khái niệm Channel ở đây nữa
  ledcWrite(SERVO_PIN, duty);
}

void controlServo(int state) {
  doorState = state;
  digitalWrite(SERVO_PIN_RELAY, LOW); // Bật relay

  if (state == 1) {
    Serial.println(">>> NATIVE: MO CUA (90 do)");
    writeServo(90);
  } else {
    Serial.println(">>> NATIVE: DONG CUA (0 do)");
    writeServo(0);
  }
}

void controlFan(int state) {
  fanState = state;
  digitalWrite(FAN_PIN, state ? LOW : HIGH);
}

void controlLED(int state) {
  ledState = state;
  digitalWrite(LED_PIN, state ? LOW : HIGH);
}

// ===================== MQTT CALLBACK =====================
void callback(char *topic, byte *payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++)
    message += (char)payload[i];
  Serial.print("Lenh den: ");
  Serial.println(message);

  DynamicJsonDocument doc(200);
  DeserializationError error = deserializeJson(doc, message);

  if (!error) {
    if (doc.containsKey("led"))
      controlLED(doc["led"]);
    if (doc.containsKey("fan"))
      controlFan(doc["fan"]);
    if (doc.containsKey("door"))
      controlServo(doc["door"]);
    lastMsg = 0; // Gửi phản hồi ngay
  }
}

void reconnect() {
  while (!client.connected()) {
    if (client.connect(deviceID, deviceID, devicePass)) {
      client.subscribe(topic_subscribe);
    } else {
      delay(2000);
    }
  }
}

// ===================== SETUP =====================
void setup() {
  Serial.begin(115200);

  pinMode(LED_PIN, OUTPUT);
  pinMode(FAN_PIN, OUTPUT);
  pinMode(SERVO_PIN_RELAY, OUTPUT);
  pinMode(LIGHTPIN, INPUT);

  digitalWrite(SERVO_PIN_RELAY, LOW); // Bật nguồn Servo

  // --- CẤU HÌNH PHẦN CỨNG PWM (Update v3.0) ---
  // Thay thế ledcSetup và ledcAttachPin bằng 1 lệnh duy nhất:
  // Cú pháp: ledcAttach(PIN, FREQ, RESOLUTION);
  ledcAttach(SERVO_PIN, pwmFreq, pwmRes);

  // Test Servo Native
  Serial.println("Test Servo Native...");
  writeServo(0);
  delay(500);
  writeServo(90);
  delay(500);
  writeServo(0);

  dht.begin();

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

// ===================== LOOP =====================
void loop() {
  if (!client.connected())
    reconnect();
  client.loop();

  unsigned long now = millis();
  if (now - lastMsg > 5000) {
    lastMsg = now;

    float h = dht.readHumidity();
    float t = dht.readTemperature();
    int lightVal = digitalRead(LIGHTPIN) == LOW ? 100 : 0;

    if (isnan(h) || isnan(t))
      return;

    String json = "{";
    json += "\"id\":\"" + String(deviceID) + "\",";
    json += "\"temp\":" + String(t) + ",";
    json += "\"hum\":" + String(h) + ",";
    json += "\"light\":" + String(lightVal) + ",";
    json += "\"ledState\":" + String(ledState) + ",";
    json += "\"fanState\":" + String(fanState) + ",";
    json += "\"doorState\":" + String(doorState);
    json += "}";

    client.publish(topic_publish, json.c_str());
  }
}