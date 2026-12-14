@echo off
rem Arrete le serveur MediCab
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installation\medicab.ps1" arreter
timeout /t 3 >nul
