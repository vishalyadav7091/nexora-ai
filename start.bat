@echo off
REM Starts backend and frontend in two windows (Windows).
start "Nexora Backend" cmd /k "cd /d %~dp0backend && (if not exist venv python -m venv venv) && call venv\Scripts\activate && pip install -r requirements.txt && uvicorn main:app --reload"
start "Nexora Frontend" cmd /k "cd /d %~dp0frontend && (if not exist node_modules npm install) && npm run dev"
echo Open http://localhost:5173 once both windows are ready.
