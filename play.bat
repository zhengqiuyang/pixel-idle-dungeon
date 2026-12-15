@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  start "" "http://127.0.0.1:8021/"
  python -m http.server 8021 --bind 127.0.0.1
) else (
  node server.mjs --open
)
if errorlevel 1 pause
