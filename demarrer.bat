@echo off
chcp 65001 >nul
title MediCab
cd /d "%~dp0"
echo === MediCab - demarrage ===
if not exist node_modules (
  echo Installation des dependances...
  call npm install || goto :err
)
if not exist prisma\cabinet.db (
  echo Creation de la base de donnees...
  call npm run setup || goto :err
)
if not exist .next\BUILD_ID (
  echo Compilation...
  call npx next build || goto :err
)
echo.
echo MediCab est accessible sur :
echo   - ce PC      : http://localhost:3000
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do echo   - telephone  : http:%%a:3000  (meme wifi)
echo.
start "" http://localhost:3000
call npm start
goto :eof
:err
echo Une erreur est survenue.
pause
