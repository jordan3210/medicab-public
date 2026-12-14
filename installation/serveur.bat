@echo off
rem Serveur MediCab (lance de facon invisible par lancer-cache.vbs)
cd /d "%~dp0.."
set PORT=3000
for /f "tokens=2 delims==" %%a in ('findstr /b /r /c:"PORT=" .env 2^>nul') do set PORT=%%~a
if not exist logs mkdir logs
echo ==== Demarrage %date% %time% (port %PORT%) ==== >> logs\medicab.log
call npx prisma db push --skip-generate >> logs\medicab.log 2>&1
call npx next start -H 0.0.0.0 -p %PORT% >> logs\medicab.log 2>&1
