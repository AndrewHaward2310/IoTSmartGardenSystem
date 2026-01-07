# IoT Smart Garden System - Quick Start Guide
# ============================================

# 1. Start all services with Docker Compose
docker-compose -f docker-compose.iot.yml up -d

# 2. Check service status
docker-compose -f docker-compose.iot.yml ps

# 3. View logs
docker-compose -f docker-compose.iot.yml logs -f

# 4. Stop all services
docker-compose -f docker-compose.iot.yml down

# ============================================
# Individual Service Commands
# ============================================

# Start only databases
docker-compose -f docker-compose.iot.yml up -d postgres mongodb redis mosquitto

# Start backend services
docker-compose -f docker-compose.iot.yml up -d api-gateway mqtt-handler

# Start frontend
docker-compose -f docker-compose.iot.yml up -d web-frontend

# ============================================
# Testing Commands
# ============================================

# Test PostgreSQL connection
docker exec iot-postgres psql -U iot_admin -d smartgarden -c "SELECT * FROM users;"

# Test MongoDB connection
docker exec iot-mongodb mongosh -u root -p mongo_secret --authenticationDatabase admin --eval "db.getSiblingDB('smartgarden').sensor_readings.find().limit(5)"

# Test MQTT broker (publish test message)
docker exec iot-mosquitto mosquitto_pub -t "home/ESP32_P1/data" -m '{"id":"ESP32_P1","temp":25.5,"hum":60,"light":100}'

# Test MQTT broker (subscribe to all)
docker exec iot-mosquitto mosquitto_sub -t "home/#" -v

# Test API health
curl http://localhost:3000/health

# Test sensor API
curl http://localhost:3000/api/sensors

# Test login
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"username":"admin","password":"admin123"}'

# ============================================
# URLs
# ============================================
# Web Dashboard: http://localhost:8080
# API Gateway: http://localhost:3000
# MQTT Broker: localhost:1883 (MQTT) / localhost:9001 (WebSocket)
# PostgreSQL: localhost:5432
# MongoDB: localhost:27017
# Redis: localhost:6379
