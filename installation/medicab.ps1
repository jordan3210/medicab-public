# Ouvre / démarre / arrête MediCab. Appelé par l'icône du Bureau (ouvrir.vbs), demarrer.bat et arreter.bat.
param([ValidateSet("ouvrir", "demarrer", "arreter")][string]$Action = "ouvrir")
$Racine = Split-Path -Parent $PSScriptRoot
Set-Location $Racine

$Port = 3000
if (Test-Path .env) {
  $ligne = Select-String -Path .env -Pattern '^\s*PORT\s*=\s*"?(\d+)' | Select-Object -First 1
  if ($ligne) { $Port = [int]$ligne.Matches[0].Groups[1].Value }
}
function Get-Ecoute { Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue }
function Show-Message($texte) {
  Add-Type -AssemblyName PresentationFramework
  [void][System.Windows.MessageBox]::Show($texte, "MediCab", "OK", "Warning")
}

if ($Action -eq "arreter") {
  $c = Get-Ecoute
  if ($c) {
    $c | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
    Write-Host "MediCab est arrêté."
  } else { Write-Host "MediCab ne tournait pas." }
  exit 0
}

if (-not (Test-Path .next\BUILD_ID)) {
  Show-Message "MediCab n'est pas encore installé : double-cliquez sur INSTALLER.bat dans le dossier $Racine."
  exit 1
}
if (-not (Get-Ecoute)) {
  Start-Process wscript.exe -ArgumentList "`"$(Join-Path $PSScriptRoot 'lancer-cache.vbs')`""
  $pret = $false
  for ($i = 0; $i -lt 90 -and -not $pret; $i++) {
    Start-Sleep 1
    try { Invoke-WebRequest "http://127.0.0.1:$Port/login" -UseBasicParsing -TimeoutSec 5 | Out-Null; $pret = $true } catch {}
  }
  if (-not $pret) { Show-Message "MediCab ne démarre pas. Envoyez le fichier $Racine\logs\medicab.log à votre support."; exit 1 }
}

# Fenêtre dédiée (sans barre d'adresse) avec Microsoft Edge ou Google Chrome, sinon le navigateur par défaut
$url = "http://localhost:$Port"
$navigateur = $null
foreach ($exe in "msedge.exe", "chrome.exe") {
  foreach ($cle in "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$exe", "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$exe") {
    $p = (Get-ItemProperty $cle -ErrorAction SilentlyContinue).'(default)'
    if ($p -and (Test-Path $p)) { $navigateur = $p; break }
  }
  if ($navigateur) { break }
}
if ($navigateur) { Start-Process $navigateur -ArgumentList "--app=$url", "--window-size=1400,900" }
else { Start-Process $url }
