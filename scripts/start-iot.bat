@echo off
echo ==========================================
echo IoT Smart Garden - Starting All Services
echo ==========================================

cd /d %~dp0

echo.
echo [1/4] Starting Docker containers...
docker-compose -f docker-compose.iot.yml up -d

echo.
echo [2/4] Waiting for services to initialize...
timeout /t 10 /nobreak

echo.
echo [3/4] Checking service status...
docker-compose -f docker-compose.iot.yml ps

echo.
echo [4/4] Testing API health...
curl -s http://localhost:3000/health

echo.
echo ==========================================
echo All services started!
echo.
echo Web Dashboard: http://localhost:8080
echo API Gateway:   http://localhost:3000
echo MQTT Broker:   localhost:1883
echo ==========================================
echo.

pause
