# 🌱 IoT Smart Garden System

[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18.x-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![MQTT](https://img.shields.io/badge/MQTT-Mosquitto-3C5280?style=for-the-badge&logo=eclipse-mosquitto&logoColor=white)](https://mosquitto.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

A complete IoT system for smart garden monitoring and control, featuring ESP32 integration, real-time sensor data visualization, and device control through web and mobile interfaces.

> **🎯 Perfect for**: Learning IoT architecture, building smart home projects, or as a foundation for production IoT systems.

## 📋 Table of Contents

- [Architecture](#architecture)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [ESP32 Configuration](#esp32-configuration)
- [Development](#development)
- [Troubleshooting](#troubleshooting)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND APPS                            │
│  ┌─────────────────┐              ┌─────────────────┐           │
│  │   Web Dashboard │              │  React Native   │           │
│  │   (Port 8080)   │              │   Mobile App    │           │
│  └────────┬────────┘              └────────┬────────┘           │
└───────────┼────────────────────────────────┼────────────────────┘
            │                                │
            ▼                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY (Port 3000)                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐         │
│  │   Auth   │  │ Sensors  │  │ Devices  │  │ Gardens  │         │
│  │  Routes  │  │  Routes  │  │  Routes  │  │  Routes  │         │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘         │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │ PostgreSQL  │  │   MongoDB   │  │    Redis    │              │
│  │   Users     │  │   Sensors   │  │   Cache     │              │
│  │   Gardens   │  │    Logs     │  │  Sessions   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                    MQTT HANDLER SERVICE                         │
│  ┌──────────────────────────────────────────────────────┐       │
│  │  Subscribe: home/+/data  │  Publish: home/+/cmd      │       │
│  └──────────────────────────────────────────────────────┘       │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                   MOSQUITTO MQTT BROKER                         │
│                    (Port 1883 / 9001 WS)                        │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                         ESP32 DEVICE                            │
│  ┌───────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐           │
│  │   DHT11   │  │   LED   │  │   Fan   │  │  Servo  │           │
│  │  Sensor   │  │         │  │         │  │  (Door) │           │
│  └───────────┘  └─────────┘  └─────────┘  └─────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

---

## ✨ Features

### Sensor Monitoring
- 🌡️ **Temperature** - Real-time temperature monitoring with DHT11
- 💧 **Humidity** - Air humidity percentage tracking
- ☀️ **Light Level** - Ambient light detection
- 📊 **Charts** - Historical data visualization with Chart.js

### Device Control
- 💡 **LED Control** - Turn lights on/off
- 🌀 **Fan Control** - Ventilation system control
- 🚪 **Door Control** - Servo-powered door open/close

### User Management
- 👤 **Multi-role system** - Admin, User, Viewer roles
- 🔐 **JWT Authentication** - Secure token-based auth
- 📧 **User approval workflow** - Admin approves new users

### Garden Management
- 🏡 **Multiple gardens** - Manage multiple garden locations
- ✅ **Approval system** - Request and approve new gardens
- 🔔 **Notifications** - Alerts for temperature thresholds

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Hardware** | ESP32, DHT11, Servo, LED, Light Sensor |
| **Message Broker** | Eclipse Mosquitto MQTT |
| **Backend** | Node.js, Express.js |
| **Databases** | PostgreSQL (users), MongoDB (sensors), Redis (cache) |
| **Web Frontend** | HTML, CSS, JavaScript, Chart.js |
| **Mobile App** | React Native, Expo |
| **Container** | Docker, Docker Compose |

---

## 🚀 Quick Start

### Prerequisites

- Docker Desktop installed
- Node.js 18+ (for local development)
- Git

### Start with Docker (Recommended)

```bash
# Clone and navigate to project
cd d:\Personal_Project\go_tutorial\user-management-api

# Start all services
docker-compose -f docker-compose.iot.yml up -d

# Check status
docker-compose -f docker-compose.iot.yml ps

# View logs
docker-compose -f docker-compose.iot.yml logs -f
```

### Or use the batch script (Windows)

```batch
# Start all services
scripts/start-iot.bat

# Stop all services
scripts/stop-iot.bat
```

### Access the System

| Service | URL |
|---------|-----|
| Web Dashboard | http://localhost:8080 |
| API Gateway | http://localhost:3000 |
| MQTT Broker | localhost:1883 |
| MQTT WebSocket | localhost:9001 |

### Default Credentials

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | Admin |
| user1 | user123 | User |

---

## 📁 Project Structure

```
user-management-api/
├── docker-compose.iot.yml      # Main Docker Compose file
│
├── mosquitto/                  # MQTT Broker config
│   └── config/
│       └── mosquitto.conf
│
├── init-scripts/               # Database initialization
│   ├── postgres/
│   │   └── 01-init.sql        # PostgreSQL schema
│   └── mongodb/
│       └── 01-init.js         # MongoDB collections
│
├── services/                   # Backend microservices
│   ├── api-gateway/           # REST API + MQTT bridge
│   │   ├── Dockerfile
│   │   ├── server.js
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── sensors.js
│   │       ├── devices.js
│   │       └── gardens.js
│   │
│   └── mqtt-handler/          # MQTT → MongoDB pipeline
│       ├── Dockerfile
│       └── handler.js
│
├── IoTProjectFinal/           # Web Dashboard
│   └── IoTProjectFinal/
│       ├── Dockerfile
│       ├── server.js
│       ├── login.html
│       ├── dashboard_admin1.html
│       └── dashboard_admin1.js
│
├── SmartGarden/               # React Native Mobile App
│   └── SmartGarden/
│       └── src/
│           └── services/
│               └── api.js
│
├── ESP32_Code/BTL_IOTMUD_IDE_25_12.ino   # ESP32 Arduino code
│
├── scripts/start-iot.bat              # Windows start script
├── scripts/stop-iot.bat               # Windows stop script
└── START.md                   # Quick start guide
```

---

## 📡 API Documentation

### Authentication

```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

Response:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "username": "admin",
    "role": "admin"
  }
}
```

### Get Sensor Data

```http
GET /api/sensors?device_id=ESP32_P1
```

Response:
```json
{
  "success": true,
  "source": "cache",
  "data": {
    "temp": 25.5,
    "hum": 60,
    "light": 100,
    "timestamp": "2026-01-06T12:00:00Z"
  }
}
```

### Control Device

```http
POST /api/devices/control
Content-Type: application/json

{
  "device_id": "ESP32_P1",
  "id": "led",
  "status": true
}
```

Response:
```json
{
  "success": true,
  "message": "Command sent: led = ON"
}
```

---

## ⚡ ESP32 Configuration

### Update MQTT Broker IP

Edit `ESP32_Code/BTL_IOTMUD_IDE_25_12.ino`:

```cpp
// Change to your computer's IP address
const char* mqtt_server = "192.168.1.YOUR_IP";
```

### MQTT Topics

| Topic | Direction | Purpose |
|-------|-----------|---------|
| `home/ESP32_P1/data` | ESP32 → Server | Sensor data (temp, hum, light) |
| `home/ESP32_P1/cmd` | Server → ESP32 | Control commands (led, fan, door) |

### Data Format (ESP32 → Server)

```json
{
  "id": "ESP32_P1",
  "temp": 25.5,
  "hum": 60,
  "light": 100
}
```

### Command Format (Server → ESP32)

```json
{"led": 1}      // Turn LED on
{"fan": 0}      // Turn fan off
{"door": 90}    // Open door (servo angle)
```

---

## 💻 Development

### Run Backend Locally

```bash
cd services/api-gateway
npm install
npm run dev
```

### Run Web Frontend Locally

```bash
cd IoTProjectFinal
npm install
npm start
```

### Run Mobile App

```bash
cd SmartGarden
npm install
npx expo start
```

### Test MQTT Messages

```bash
# Subscribe to all topics
docker exec iot-mosquitto mosquitto_sub -t "home/#" -v

# Simulate ESP32 data
docker exec iot-mosquitto mosquitto_pub -t "home/ESP32_P1/data" -m '{"id":"ESP32_P1","temp":25.5,"hum":60,"light":100}'
```

---

## 🔧 Troubleshooting

### Services not starting

```bash
# Check logs
docker-compose -f docker-compose.iot.yml logs api-gateway

# Rebuild containers
docker-compose -f docker-compose.iot.yml up -d --build
```

### Database connection issues

```bash
# Check PostgreSQL
docker exec iot-postgres psql -U iot_admin -d smartgarden -c "SELECT 1"

# Check MongoDB
docker exec iot-mongodb mongosh -u root -p mongo_secret --eval "db.adminCommand('ping')"
```

### ESP32 not connecting

1. Check WiFi credentials in `.ino` file
2. Verify MQTT broker IP is correct
3. Ensure port 1883 is accessible
4. Check serial monitor for connection status

---

## 📄 License

MIT License - Feel free to use and modify for your projects.

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open a Pull Request
