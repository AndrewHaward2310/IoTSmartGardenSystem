@echo off
echo ==========================================
echo IoT Smart Garden - Stopping All Services
echo ==========================================

cd /d %~dp0

docker-compose -f docker-compose.iot.yml down

echo.
echo All services stopped!
echo.

pause
