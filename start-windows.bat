@echo off
title Second Life Nepal Server
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo.
  echo [!] Node.js is not installed on this computer.
  echo     Please install Node.js 22.5+ (LTS) from https://nodejs.org
  echo     and then double-click this file again.
  echo.
  pause
  exit /b 1
)

node scripts\start.mjs
if %errorlevel% neq 0 (
  echo.
  pause
)
