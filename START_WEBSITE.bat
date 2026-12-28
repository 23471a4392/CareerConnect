@echo off
setlocal EnableExtensions
title CareerConnect — Smart Job Portal

cd /d "%~dp0"

echo ========================================================
echo   CareerConnect — Smart Job Portal ^& Recruitment System
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Please install Node.js LTS from https://nodejs.org/ and try again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm is not available in PATH.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] Installing dependencies ^(first-time setup^)...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed. Check your internet connection and retry.
    pause
    exit /b 1
  )
) else (
  echo [1/2] Dependencies found.
)

echo [2/2] Starting CareerConnect local server...
echo The browser will open automatically at the active localhost URL.
echo To stop the server later, close this window or run STOP_WEBSITE.bat.
echo.

call npm run dev -- --open

if errorlevel 1 (
  echo.
  echo [ERROR] Dev server exited unexpectedly.
  pause
  exit /b 1
)

endlocal
