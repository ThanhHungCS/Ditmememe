@echo off
setlocal
cd /d "%~dp0"
set "PATH=%~dp0..\tools-local;%PATH%"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Khong tim thay Node.js. Cai Node.js LTS tu https://nodejs.org/
 pause
 exit /b 1
)
if not exist admin\base.js (
 node mobile\build.mjs
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
if /i not "%~1"=="--no-browser" start "" "http://127.0.0.1:4173/admin/"
node preview.mjs
if errorlevel 1 pause
