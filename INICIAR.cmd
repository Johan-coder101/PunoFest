@echo off
cd /d "%~dp0"
node -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0:1)" || (echo Instala Node.js 24 desde nodejs.org & pause & exit /b 1)
if not exist node_modules (call npm ci || (pause & exit /b 1))
call npm run build || (pause & exit /b 1)
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process http://localhost:4174"
node server.mjs
pause
