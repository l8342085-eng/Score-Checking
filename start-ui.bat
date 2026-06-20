@echo off
setlocal
cd /d "%~dp0"

echo Score Reminder local launcher
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found.
  echo Please install the Node.js LTS version from https://nodejs.org/
  echo After installing Node.js, close this window and run start-ui.bat again.
  echo.
  pause
  exit /b 1
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo npm was not found.
  echo Please reinstall the Node.js LTS version and make sure npm is included.
  echo.
  pause
  exit /b 1
)

if not exist "package.json" (
  echo package.json was not found.
  echo Please run this file from the complete score-checking project folder.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo First run detected. Installing dependencies...
  echo This may take a few minutes.
  echo.
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo Dependency installation failed.
    echo Please check your network connection, then run start-ui.bat again.
    echo.
    pause
    exit /b 1
  )
  echo.
)

echo Starting the local management page...
start "Score Checker UI" cmd /k "npm.cmd start"
timeout /t 2 >nul
start "" "http://127.0.0.1:30619/"

endlocal
