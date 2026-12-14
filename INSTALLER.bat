@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installation\installer.ps1" %*
if errorlevel 1 (echo. & echo Linstallation a rencontre une erreur. Voir le message ci-dessus.)
pause
