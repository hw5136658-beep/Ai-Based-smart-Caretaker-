@echo off
title EchoSphere - Alexa Voice Assistant
color 0b

echo ====================================================================
echo        Starting EchoSphere Alexa-Style Voice Assistant...
echo ====================================================================
echo.

:: Detect Python executable
set "PY_CMD="
where python >nul 2>nul
if %errorlevel% equ 0 (
    set "PY_CMD=python"
) else (
    where py >nul 2>nul
    if %errorlevel% equ 0 (
        set "PY_CMD=py"
    )
)

if "%PY_CMD%"=="" (
    echo [ERROR] Python was not found in your system PATH.
    echo Please install Python 3.8+ from https://www.python.org/
    echo Or open frontend/index.html directly in Google Chrome or Microsoft Edge.
    pause
    exit /b 1
)

echo [1/2] Launching backend server on port 8080...
start /b "" %PY_CMD% -u "%~dp0backend\server.py"

echo [2/2] Waiting for server to initialize...
timeout /t 2 /nobreak >nul

echo Opening browser at http://localhost:8080 ...
start "" "http://localhost:8080"

echo.
echo EchoSphere is running! Press Ctrl+C in this window to stop.
echo.
pause
