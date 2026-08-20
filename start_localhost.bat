@echo off
title ConnectPulse Localhost Server
cls
echo ========================================================
echo   Starting ConnectPulse Real-Time Communication App
echo ========================================================
echo.
cd /d "%~dp0"

echo [1/2] Checking Node.js environment...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not added to PATH.
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [2/2] Launching ConnectPulse Server on http://localhost:5000 ...
echo.
echo Opening browser...
start http://localhost:5000

echo.
echo Server is running! Keep this window open.
echo Press Ctrl+C to stop the server.
echo.
npm start

pause
