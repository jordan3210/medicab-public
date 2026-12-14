' Lance le serveur MediCab sans fenetre
Set fso = CreateObject("Scripting.FileSystemObject")
dossier = fso.GetParentFolderName(WScript.ScriptFullName)
CreateObject("WScript.Shell").Run "cmd /c """ & dossier & "\serveur.bat""", 0, False
