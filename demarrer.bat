@echo off
rem Demarre MediCab (si besoin) et ouvre le navigateur
cd /d "%~dp0"
if not exist .next\BUILD_ID (
  echo MediCab n'est pas encore installe : lancement de INSTALLER.bat
  call "%~dp0INSTALLER.bat"
  goto :eof
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installation\medicab.ps1" demarrer
if errorlevel 1 pause
