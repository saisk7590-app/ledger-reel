@echo off
echo ========================================================
echo   Starting Ledger & Reel Full-Stack Application
echo   Database: PostgreSQL (ledger_reel_db)
echo ========================================================

:: 1. Start Backend in a separate window
start "Ledger & Reel Backend (Flask)" cmd /k "cd /d %~dp0backend && python run.py"

:: 2. Start Frontend in a separate window
start "Ledger & Reel Frontend (Vite)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Application is booting up!
echo - Flask Backend: http://127.0.0.1:5000/api
echo - React Frontend: http://localhost:5173
echo.
pause
