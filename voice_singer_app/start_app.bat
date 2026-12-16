@echo off
chcp 65001 > nul
echo 🎤 歌声アプリを起動しています...
start http://localhost:8000
python app.py
pause
