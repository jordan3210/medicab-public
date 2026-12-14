<#
  MediCab — installation sur le PC du cabinet
  Lancez INSTALLER.bat (double-clic). Peut être relancé sans risque : les données existantes sont conservées.
  Options : -SansSysteme (ne touche ni au pare-feu, ni au démarrage automatique, ni au bureau)
            -NonInteractif (lit CABINET_NAME, DOCTOR_NAME, ADMIN_EMAIL, ADMIN_PASSWORD… dans l'environnement)
#>
param([switch]$SansSysteme, [switch]$NonInteractif, [int]$Port = 3000)
$ErrorActionPreference = "Stop"
$Racine = Split-Path -Parent $PSScriptRoot
Set-Location $Racine
$Host.UI.RawUI.WindowTitle = "Installation MediCab"

function Etape($t) { Write-Host ""; Write-Host "▶ $t" -ForegroundColor Cyan }
function Ok($t) { Write-Host "  ✓ $t" -ForegroundColor Green }
function Info($t) { Write-Host "  $t" }
function Demander($question, $defaut = "") {
  if ($NonInteractif) { return $defaut }
  $r = Read-Host "  $question$(if ($defaut) { " [$defaut]" })"
  if ([string]::IsNullOrWhiteSpace($r)) { return $defaut } else { return $r.Trim() }
}
function OuiNon($question) {
  if ($NonInteractif) { return $true }
  $r = Read-Host "  $question (O/n)"
  return -not ($r -match '^[nN]')
}
function Executer($cmd) {
  & cmd /c "$cmd 2>&1"
  if ($LASTEXITCODE -ne 0) { throw "La commande a échoué : $cmd" }
}

Write-Host "==============================================" -ForegroundColor DarkCyan
Write-Host "        MediCab — Installation du cabinet      " -ForegroundColor DarkCyan
Write-Host "==============================================" -ForegroundColor DarkCyan

# 0. Port déjà configuré et arrêt du serveur en cours (sinon ses fichiers sont verrouillés pendant la mise à jour)
if (Test-Path .env) {
  $l = Select-String -Path .env -Pattern '^\s*PORT\s*=\s*"?(\d+)' | Select-Object -First 1
  if ($l) { $Port = [int]$l.Matches[0].Groups[1].Value }
}
$occupe = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($occupe) {
  Write-Host "  MediCab est en cours d'exécution : arrêt le temps de la mise à jour."
  $occupe | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
  Start-Sleep 2
}

# 1. Node.js
Etape "Vérification de Node.js"
$node = Get-Command node -ErrorAction SilentlyContinue
$version = if ($node) { [int]((& node -v).TrimStart("v").Split(".")[0]) } else { 0 }
if ($version -lt 20) {
  Info "Node.js 20 ou plus récent est nécessaire (trouvé : $(if ($version) { "v$version" } else { 'aucun' }))."
  if ((Get-Command winget -ErrorAction SilentlyContinue) -and (OuiNon "Installer Node.js LTS maintenant avec winget ?")) {
    winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js installé : fermez cette fenêtre et relancez INSTALLER.bat." }
  } else {
    throw "Installez Node.js LTS depuis https://nodejs.org puis relancez INSTALLER.bat."
  }
}
Ok "Node.js $(& node -v)"

# 2. Dépendances
Etape "Installation des composants (quelques minutes la première fois)"
if (Test-Path package-lock.json) { Executer "npm ci --no-audit --no-fund" } else { Executer "npm install --no-audit --no-fund" }
Executer "npx prisma generate"
Ok "Composants installés"

# 3. Configuration
Etape "Configuration"
if (-not (Test-Path .env)) {
  $bytes = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $secret = -join ($bytes | ForEach-Object { $_.ToString("x2") })
  "DATABASE_URL=`"file:./cabinet.db`"`nAUTH_SECRET=`"$secret`"`nPORT=$Port`n" | Set-Content -Encoding ascii .env
  Ok "Fichier .env créé avec une clé secrète unique"
} else { Ok "Configuration existante conservée" }

# 4. Base de données
Etape "Base de données"
# Le marqueur n'est créé qu'une fois le compte administrateur en place : une installation interrompue reprend ici.
$marqueur = Join-Path $Racine "prisma\.installe"
$nouvelle = -not (Test-Path $marqueur)
Executer "npx prisma db push --skip-generate"
if ($nouvelle) {
  Info "Première installation : renseignons le cabinet (modifiable ensuite dans Paramètres)."
  $env:CABINET_NAME = Demander "Nom du cabinet" ($env:CABINET_NAME, "Cabinet Médical" | Where-Object { $_ } | Select-Object -First 1)
  $env:DOCTOR_NAME  = Demander "Nom du médecin (ex : Dr. Ghizlane …)" ($env:DOCTOR_NAME, "Dr." | Where-Object { $_ } | Select-Object -First 1)
  $env:CITY         = Demander "Ville" $env:CITY
  $env:PHONE        = Demander "Téléphone du cabinet" $env:PHONE
  $env:ADMIN_EMAIL  = Demander "Email de connexion de l'administrateur" ($env:ADMIN_EMAIL, "admin@cabinet.ma" | Where-Object { $_ } | Select-Object -First 1)
  if (-not $NonInteractif) {
    do {
      $p1 = Read-Host "  Mot de passe administrateur (8 caractères min.)" -AsSecureString
      $p2 = Read-Host "  Confirmez le mot de passe" -AsSecureString
      $t1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p1))
      $t2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p2))
      if ($t1.Length -lt 8) { Write-Host "  Trop court." -ForegroundColor Yellow } elseif ($t1 -ne $t2) { Write-Host "  Les mots de passe ne correspondent pas." -ForegroundColor Yellow }
    } until ($t1.Length -ge 8 -and $t1 -eq $t2)
    $env:ADMIN_PASSWORD = $t1
  }
  & cmd /c "npx tsx prisma/empty.ts 2>&1"
  $code = $LASTEXITCODE
  Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
  if ($code -eq 2) { Ok "La base contient déjà des données : elles sont conservées" }
  elseif ($code -ne 0) { throw "La création de la base a échoué." }
  else { Ok "Base vide créée (aucune donnée de démonstration)" }
  New-Item -ItemType File -Force $marqueur | Out-Null
} else {
  Ok "Base existante conservée et mise à jour"
}

# 5. Compilation
Etape "Préparation de l'application"
Executer "npx next build"
Ok "Application prête"

if (-not $SansSysteme) {
  # 6. Pare-feu (téléphones / tablettes)
  Etape "Accès depuis les téléphones et tablettes du cabinet"
  if (OuiNon "Autoriser les appareils du wifi du cabinet à se connecter (pare-feu Windows, demande une confirmation) ?") {
    $regle = "if (-not (Get-NetFirewallRule -DisplayName 'MediCab' -ErrorAction SilentlyContinue)) { New-NetFirewallRule -DisplayName 'MediCab' -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -Profile Private,Domain | Out-Null }"
    try {
      Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList "-NoProfile -Command $regle"
      Ok "Règle de pare-feu « MediCab » active (réseaux privés uniquement)"
      $profils = Get-NetConnectionProfile -ErrorAction SilentlyContinue | Where-Object { $_.NetworkCategory -eq "Public" }
      if ($profils) { Write-Host "  ⚠ Le réseau « $($profils[0].Name) » est en mode Public : passez-le en Privé (Paramètres Windows > Réseau) pour que les téléphones y accèdent." -ForegroundColor Yellow }
    } catch { Write-Host "  ⚠ Autorisation refusée : les téléphones ne pourront pas se connecter (relancez l'installation pour réessayer)." -ForegroundColor Yellow }
  }

  # 7. Démarrage automatique + raccourcis
  Etape "Démarrage automatique et raccourcis"
  $wsh = New-Object -ComObject WScript.Shell
  $vbs = Join-Path $Racine "installation\lancer-cache.vbs"
  $lnk = $wsh.CreateShortcut((Join-Path ([Environment]::GetFolderPath("Startup")) "MediCab.lnk"))
  $lnk.TargetPath = "wscript.exe"; $lnk.Arguments = "`"$vbs`""; $lnk.WorkingDirectory = $Racine; $lnk.Description = "Serveur MediCab"; $lnk.Save()
  Ok "MediCab démarrera automatiquement à l'ouverture de session Windows"
  $bureau = [Environment]::GetFolderPath("Desktop")
  "[InternetShortcut]`r`nURL=http://localhost:$Port`r`n" | Set-Content -Encoding ascii (Join-Path $bureau "MediCab.url")
  Ok "Raccourci « MediCab » placé sur le bureau"
}

# 8. Lancement
Etape "Démarrage de MediCab"
$occupe = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($occupe) { $occupe | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }; Start-Sleep 2 }
Start-Process wscript.exe -ArgumentList "`"$(Join-Path $Racine 'installation\lancer-cache.vbs')`""
$pret = $false
for ($i = 0; $i -lt 60 -and -not $pret; $i++) { Start-Sleep 1; try { Invoke-WebRequest "http://127.0.0.1:$Port/login" -UseBasicParsing -TimeoutSec 5 | Out-Null; $pret = $true } catch {} }
if (-not $pret) { throw "MediCab ne répond pas. Consultez le journal : logs\medicab.log" }
Ok "MediCab fonctionne"

$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -ExpandProperty IPAddress
Write-Host ""
Write-Host "==============================================" -ForegroundColor Green
Write-Host "  Installation terminée !" -ForegroundColor Green
Write-Host "  Sur ce PC        : http://localhost:$Port"
foreach ($ip in $ips) { Write-Host "  Téléphone/tablette : http://${ip}:$Port  (même wifi)" }
Write-Host "  Le QR code d'accès mobile est dans Paramètres."
Write-Host "==============================================" -ForegroundColor Green
if (-not $SansSysteme -and -not $NonInteractif) { Start-Process "http://localhost:$Port" }
