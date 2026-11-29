@echo off
chcp 65001 >nul
echo 正在啟動法鼓山繪本禪行導覽（含《法鼓全集》即時檢索）...
start "" http://127.0.0.1:8768/
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8768
