<#
  MediCab : installation sur le PC du cabinet.
  Double-clic sur INSTALLER.bat. Une seule question : le mot de passe. Tout le reste vient de installation\cabinet.ini
  et se modifie ensuite dans Paramètres.
  Relancer l'installateur met MediCab à jour : les données (prisma\cabinet.db), la configuration (.env) et les sauvegardes sont conservées.

  Options : -Destination <dossier>  (défaut C:\MediCab ; le programme y est copié)
            -SansSysteme            (ni pare-feu, ni démarrage automatique, ni raccourcis, ni ouverture de fenêtre)
            -NonInteractif          (mot de passe lu dans ADMIN_PASSWORD)
#>
param([switch]$SansSysteme, [switch]$NonInteractif, [int]$Port = 3000, [string]$Destination = "C:\MediCab")
$ErrorActionPreference = "Stop"
$Host.UI.RawUI.WindowTitle = "Installation de MediCab"
$Source = Split-Path -Parent $PSScriptRoot

function Etape($t) { Write-Host ""; Write-Host "  ▶ $t" -ForegroundColor Cyan }
function Ok($t) { Write-Host "    ✓ $t" -ForegroundColor Green }
function Info($t) { Write-Host "    $t" }
function Attention($t) { Write-Host "    ⚠ $t" -ForegroundColor Yellow }
function Executer($cmd) {
  & cmd /c "$cmd 2>&1" | ForEach-Object { Write-Host "      $_" -ForegroundColor DarkGray }
  if ($LASTEXITCODE -ne 0) { throw "La commande a échoué : $cmd" }
}

Clear-Host
Write-Host ""
Write-Host "   ╔══════════════════════════════════════════════╗" -ForegroundColor DarkCyan
Write-Host "   ║            Installation de MediCab           ║" -ForegroundColor DarkCyan
Write-Host "   ║   Laissez faire : environ 10 minutes, avec   ║" -ForegroundColor DarkCyan
Write-Host "   ║   une seule question (votre mot de passe).   ║" -ForegroundColor DarkCyan
Write-Host "   ╚══════════════════════════════════════════════╝" -ForegroundColor DarkCyan

# 0. Copie du programme dans son dossier définitif (C:\MediCab), où qu'ait été ouvert le zip
$cible = [IO.Path]::GetFullPath($Destination)
if ([IO.Path]::GetFullPath($Source).TrimEnd('\') -ne $cible.TrimEnd('\')) {
  Etape "Copie de MediCab dans $cible"
  try { New-Item -ItemType Directory -Force $cible | Out-Null }
  catch { $cible = Join-Path $env:USERPROFILE "MediCab"; New-Item -ItemType Directory -Force $cible | Out-Null }
  & robocopy $Source $cible /E /NFL /NDL /NJH /NJS /NP /XD node_modules .next logs backups .git /XF cabinet.db .env .installe | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "Impossible de copier les fichiers vers $cible" }
  Ok "Programme copié"
  $args2 = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $cible "installation\installer.ps1"), "-Port", $Port, "-Destination", $cible)
  if ($SansSysteme) { $args2 += "-SansSysteme" }
  if ($NonInteractif) { $args2 += "-NonInteractif" }
  & powershell @args2
  exit $LASTEXITCODE
}
$Racine = $cible
Set-Location $Racine
Get-ChildItem -Recurse -File -ErrorAction SilentlyContinue -Exclude *.db | Where-Object { $_.FullName -notmatch '\\node_modules\\' } | Unblock-File -ErrorAction SilentlyContinue

# Valeurs pré-remplies du cabinet
$ini = @{ CABINET_NAME = "Cabinet Médical"; DOCTOR_NAME = "Dr."; SPECIALTY = "Médecine générale"; CITY = ""; PHONE = ""; ADDRESS = ""; ADMIN_EMAIL = "admin@cabinet.ma" }
if (Test-Path installation\cabinet.ini) {
  foreach ($l in Get-Content -Encoding UTF8 installation\cabinet.ini) {
    if ($l -match '^\s*([A-Z_]+)\s*=\s*(.*?)\s*$') { $ini[$Matches[1]] = $Matches[2] }
  }
}
foreach ($k in @($ini.Keys)) { if (-not [Environment]::GetEnvironmentVariable($k)) { [Environment]::SetEnvironmentVariable($k, $ini[$k]) } }

# Port déjà configuré, et arrêt du serveur en cours (sinon ses fichiers sont verrouillés pendant la mise à jour)
if (Test-Path .env) {
  $l = Select-String -Path .env -Pattern '^\s*PORT\s*=\s*"?(\d+)' | Select-Object -First 1
  if ($l) { $Port = [int]$l.Matches[0].Groups[1].Value }
}
$occupe = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($occupe) {
  Info "MediCab est ouvert : arrêt le temps de la mise à jour."
  $occupe | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
  Start-Sleep 2
}

# 1. Node.js
Etape "Vérification du moteur (Node.js)"
$node = Get-Command node -ErrorAction SilentlyContinue
$version = if ($node) { [int]((& node -v).TrimStart("v").Split(".")[0]) } else { 0 }
if ($version -lt 20) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Info "Installation de Node.js (Windows peut demander une confirmation : cliquez sur Oui)…"
    winget install --id OpenJS.NodeJS.LTS -e --silent --accept-source-agreements --accept-package-agreements | Out-Null
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
  }
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Start-Process "https://nodejs.org/fr/download"
    throw "Node.js est nécessaire. La page de téléchargement vient de s'ouvrir : installez la version « LTS » (Suivant, Suivant…), puis relancez INSTALLER.bat."
  }
}
Ok "Node.js $(& node -v)"

# 2. Composants
Etape "Téléchargement des composants (quelques minutes la première fois)"
Executer "npm ci --no-audit --no-fund --loglevel=error"
Executer "npx prisma generate"
Ok "Composants installés"

# 3. Configuration
if (-not (Test-Path .env)) {
  $bytes = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $secret = -join ($bytes | ForEach-Object { $_.ToString("x2") })
  "DATABASE_URL=`"file:./cabinet.db`"`nAUTH_SECRET=`"$secret`"`nPORT=$Port`n" | Set-Content -Encoding ascii .env
}

# 4. Base de données (le marqueur n'est créé qu'une fois le compte administrateur en place : une installation interrompue reprend ici)
Etape "Préparation du dossier du cabinet"
$marqueur = Join-Path $Racine "prisma\.installe"
Executer "npx prisma db push --skip-generate"
if (-not (Test-Path $marqueur)) {
  if (-not $NonInteractif) {
    Write-Host ""
    Write-Host "    ┌──────────────────────────────────────────────────────────┐" -ForegroundColor White
    Write-Host "    │  Choisissez votre mot de passe MediCab (8 caractères min.)│" -ForegroundColor White
    Write-Host "    │  Les caractères ne s'affichent pas pendant la frappe :   │" -ForegroundColor White
    Write-Host "    │  c'est normal. Tapez-le puis appuyez sur Entrée.         │" -ForegroundColor White
    Write-Host "    └──────────────────────────────────────────────────────────┘" -ForegroundColor White
    do {
      $p1 = Read-Host "    Mot de passe" -AsSecureString
      $p2 = Read-Host "    Encore une fois, pour vérifier" -AsSecureString
      $t1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p1))
      $t2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p2))
      if ($t1.Length -lt 8) { Attention "Trop court : 8 caractères minimum. Recommençons." }
      elseif ($t1 -ne $t2) { Attention "Les deux saisies sont différentes. Recommençons." }
    } until ($t1.Length -ge 8 -and $t1 -eq $t2)
    $env:ADMIN_PASSWORD = $t1
  }
  & cmd /c "npx tsx prisma/empty.ts 2>&1" | ForEach-Object { Write-Host "      $_" -ForegroundColor DarkGray }
  $code = $LASTEXITCODE
  Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
  if ($code -eq 2) { Ok "Données existantes conservées" }
  elseif ($code -ne 0) { throw "La création du dossier du cabinet a échoué." }
  else { Ok "Cabinet créé. Identifiant de connexion : $env:ADMIN_EMAIL" }
  New-Item -ItemType File -Force $marqueur | Out-Null
} else {
  Ok "Données existantes conservées"
}

# 5. Compilation
Etape "Finalisation de l'application"
Executer "npx next build"
Ok "Application prête"

if (-not $SansSysteme) {
  # 6. Accès wifi (téléphones / tablettes) : une confirmation Windows
  Etape "Accès depuis les téléphones du cabinet"
  if (-not (Get-NetFirewallRule -DisplayName "MediCab" -ErrorAction SilentlyContinue)) {
    Info "Windows va demander une autorisation : cliquez sur Oui."
    $regle = "New-NetFirewallRule -DisplayName 'MediCab' -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -Profile Private,Domain | Out-Null"
    try { Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList "-NoProfile -Command $regle"; Ok "Téléphones autorisés (wifi privé uniquement)" }
    catch { Attention "Autorisation refusée : MediCab fonctionne sur ce PC, mais pas encore sur les téléphones (relancez INSTALLER.bat pour réessayer)." }
  } else { Ok "Déjà autorisé" }
  if (Get-NetConnectionProfile -ErrorAction SilentlyContinue | Where-Object { $_.NetworkCategory -eq "Public" }) {
    Attention "Le wifi est en mode « Public » : pour les téléphones, passez-le en « Privé » (Paramètres Windows › Réseau et Internet › Wi-Fi)."
  }

  # 7. Démarrage automatique + icônes
  Etape "Icône MediCab et démarrage automatique"
  $wsh = New-Object -ComObject WScript.Shell
  $ico = Join-Path $Racine "installation\medicab.ico"
  $ouvrir = Join-Path $Racine "installation\ouvrir.vbs"
  foreach ($dossier in @([Environment]::GetFolderPath("Desktop"), [Environment]::GetFolderPath("Programs"))) {
    $lnk = $wsh.CreateShortcut((Join-Path $dossier "MediCab.lnk"))
    $lnk.TargetPath = "wscript.exe"; $lnk.Arguments = "`"$ouvrir`""; $lnk.WorkingDirectory = $Racine
    $lnk.IconLocation = "$ico,0"; $lnk.Description = "Ouvrir MediCab"; $lnk.Save()
  }
  Remove-Item (Join-Path ([Environment]::GetFolderPath("Desktop")) "MediCab.url") -ErrorAction SilentlyContinue
  $auto = $wsh.CreateShortcut((Join-Path ([Environment]::GetFolderPath("Startup")) "MediCab.lnk"))
  $auto.TargetPath = "wscript.exe"; $auto.Arguments = "`"$(Join-Path $Racine 'installation\lancer-cache.vbs')`""
  $auto.WorkingDirectory = $Racine; $auto.Description = "Serveur MediCab"; $auto.Save()
  Ok "Icône « MediCab » sur le Bureau et dans le menu Démarrer"
  Ok "MediCab démarrera tout seul avec Windows"
}

# 8. Lancement
Etape "Démarrage de MediCab"
Start-Process wscript.exe -ArgumentList "`"$(Join-Path $Racine 'installation\lancer-cache.vbs')`""
$pret = $false
for ($i = 0; $i -lt 90 -and -not $pret; $i++) { Start-Sleep 1; try { Invoke-WebRequest "http://127.0.0.1:$Port/login" -UseBasicParsing -TimeoutSec 5 | Out-Null; $pret = $true } catch {} }
if (-not $pret) { throw "MediCab ne répond pas. Journal : $Racine\logs\medicab.log" }
Ok "MediCab fonctionne"

$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -ExpandProperty IPAddress
Write-Host ""
Write-Host "   ╔══════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "   ║        C'est installé, bienvenue !           ║" -ForegroundColor Green
Write-Host "   ╚══════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host "    Identifiant : $env:ADMIN_EMAIL"
Write-Host "    Ensuite, ouvrez MediCab avec l'icône du Bureau."
foreach ($ip in $ips) { Write-Host "    Téléphone (même wifi) : http://${ip}:$Port" -ForegroundColor DarkGray }
if (-not $SansSysteme) {
  Write-Host "    MediCab s'ouvre… vous pouvez fermer cette fenêtre." -ForegroundColor Green
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Racine "installation\medicab.ps1") ouvrir
}
