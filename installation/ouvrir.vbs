' Icone MediCab du Bureau : demarre le serveur si besoin et ouvre la fenetre MediCab, sans console
Set fso = CreateObject("Scripting.FileSystemObject")
dossier = fso.GetParentFolderName(WScript.ScriptFullName)
CreateObject("WScript.Shell").Run "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & dossier & "\medicab.ps1"" ouvrir", 0, False
