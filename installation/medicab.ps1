# Démarre / arrête MediCab. Appelé par demarrer.bat et arreter.bat.
param([ValidateSet("demarrer", "arreter")][string]$Action = "demarrer")
$Racine = Split-Path -Parent $PSScriptRoot
Set-Location $Racine

$Port = 3000
if (Test-Path .env) {
  $ligne = Select-String -Path .env -Pattern '^\s*PORT\s*=\s*"?(\d+)' | Select-Object -First 1
  if ($ligne) { $Port = [int]$ligne.Matches[0].Groups[1].Value }
}
function Get-Ecoute { Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue }

if ($Action -eq "arreter") {
  $c = Get-Ecoute
  if ($c) {
    $c | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
    Write-Host "MediCab est arrêté."
  } else { Write-Host "MediCab ne tournait pas." }
  exit 0
}

if (-not (Test-Path .next\BUILD_ID)) {
  Write-Host "MediCab n'est pas encore installé : lancez INSTALLER.bat." -ForegroundColor Yellow
  exit 1
}
if (-not (Get-Ecoute)) {
  Write-Host "Démarrage de MediCab…"
  Start-Process wscript.exe -ArgumentList "`"$(Join-Path $PSScriptRoot 'lancer-cache.vbs')`""
  $pret = $false
  for ($i = 0; $i -lt 60 -and -not $pret; $i++) {
    Start-Sleep 1
    try { Invoke-WebRequest "http://127.0.0.1:$Port/login" -UseBasicParsing -TimeoutSec 5 | Out-Null; $pret = $true } catch {}
  }
  if (-not $pret) { Write-Host "MediCab ne répond pas. Consultez logs\medicab.log" -ForegroundColor Red; exit 1 }
}
Start-Process "http://localhost:$Port"
