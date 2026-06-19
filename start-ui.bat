@echo off
cd /d "%~dp0"
start "Score Checker UI" cmd /k "npm.cmd start"
timeout /t 2 >nul
start "" "http://127.0.0.1:30619/"
