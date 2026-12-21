@echo off
cd /d "%~dp0"
docker compose up --build -d
if errorlevel 1 (
  echo Docker did not start. Make sure Docker Desktop is running and backend\.env exists.
  pause
  exit /b 1
)
echo Nexora is starting at http://localhost:8080
start "" "http://localhost:8080"
