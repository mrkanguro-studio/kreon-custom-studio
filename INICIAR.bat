@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Instala Node.js 24 LTS desde https://nodejs.org/es y vuelve a abrir este archivo.
  pause
  exit /b 1
)
node -e "const [v,m]=process.versions.node.split('.').map(Number);require('node:sqlite');if(v<22||(v===22&&m<13))process.exit(1)" >nul 2>&1
if errorlevel 1 (
  echo Se necesita Node.js 22.13 o superior con SQLite. Recomendamos Node.js 24 LTS.
  pause
  exit /b 1
)
echo KREON Custom Studio
echo Manten abierta esta ventana. Para finalizar presiona Ctrl+C.
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:4173"
node server/local.js --port 4173
if errorlevel 1 pause
endlocal
