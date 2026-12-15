@echo off
chcp 65001 >nul
title Installation de MediCab
cd /d "%~dp0"
if exist "%~dp0installation\installer.ps1" goto :installer

rem Lance depuis l'apercu du zip (seul ce fichier a ete extrait) : on extrait tout le zip nous-memes
set "ZIP="
for %%Z in ("%USERPROFILE%\Downloads\MediCab*.zip" "%USERPROFILE%\Téléchargements\MediCab*.zip" "%USERPROFILE%\Desktop\MediCab*.zip" "%USERPROFILE%\OneDrive\Desktop\MediCab*.zip" "%USERPROFILE%\OneDrive\Bureau\MediCab*.zip") do if not defined ZIP set "ZIP=%%~fZ"
if not defined ZIP (
  echo.
  echo   Impossible de trouver le fichier MediCab.zip.
  echo   Faites un clic droit sur MediCab.zip, choisissez "Extraire tout...", puis
  echo   double-cliquez sur INSTALLER.bat dans le dossier extrait.
  echo.
  pause
  exit /b 1
)
echo   Extraction de MediCab...
set "EXTRACT=%TEMP%\MediCab-installation"
powershell -NoProfile -Command "Remove-Item -Recurse -Force $env:EXTRACT -ErrorAction SilentlyContinue; Expand-Archive -LiteralPath $env:ZIP -DestinationPath $env:EXTRACT -Force"
if not exist "%EXTRACT%\MediCab\INSTALLER.bat" (echo   Extraction impossible. & pause & exit /b 1)
call "%EXTRACT%\MediCab\INSTALLER.bat" %*
exit /b

:installer
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installation\installer.ps1" %*
if errorlevel 1 (
  echo.
  echo   L'installation s'est arretee sur une erreur ^(message ci-dessus^).
  echo   Relancez INSTALLER.bat : elle reprendra la ou elle s'est arretee.
)
echo.
pause
