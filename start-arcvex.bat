@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 LTS or newer, then run this launcher again.
  exit /b 1
)
call npm ls --depth=0 >nul 2>nul
if errorlevel 1 (
  call npm ci
  if errorlevel 1 exit /b 1
)
call npm run dev
