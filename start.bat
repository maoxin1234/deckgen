@echo off
REM ============================================================
REM  DeckGen one-click launcher (Windows)
REM  Double-click to run. First launch installs deps + creates
REM  .env.local (offline mode). Pass "prod" for a production build:
REM      start.bat prod
REM ============================================================
setlocal
cd /d "%~dp0"
title DeckGen

where node >nul 2>nul
if errorlevel 1 (
  echo [DeckGen] Node.js 18+ is required. Install it from https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [DeckGen] Installing dependencies ^(first run, may take a minute^)...
  call npm install
  if errorlevel 1 (
    echo [DeckGen] npm install failed.
    pause
    exit /b 1
  )
)

if not exist ".env.local" (
  copy ".env.example" ".env.local" >nul
  echo [DeckGen] Created .env.local - running in OFFLINE mode.
  echo [DeckGen] Add an API key in .env.local to enable real AI generation.
)

if /i "%~1"=="prod" (
  echo [DeckGen] Building for production...
  call npm run build
  if errorlevel 1 (
    echo [DeckGen] Build failed.
    pause
    exit /b 1
  )
  echo [DeckGen] Starting at http://localhost:3000  ^(close this window to stop^)
  start "DeckGen Browser" /min cmd /c "timeout /t 4 >nul & start http://localhost:3000"
  call npm run start
) else (
  echo [DeckGen] Starting dev server at http://localhost:3000  ^(press Ctrl+C to stop^)
  start "DeckGen Browser" /min cmd /c "timeout /t 6 >nul & start http://localhost:3000"
  call npm run dev
)

pause
