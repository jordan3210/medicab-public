# MediCab — Installation sur le PC du cabinet

Temps nécessaire : environ 15 minutes, avec une connexion internet.

## 1. Avant de commencer
- Un PC sous **Windows 10 ou 11**, celui qui reste allumé au cabinet pendant les consultations.
- Une connexion internet, seulement pour l'installation.
- Copiez le dossier **MediCab** à un endroit stable, par exemple `C:\MediCab`. Évitez le Bureau et les Téléchargements.

## 2. Installer
1. Ouvrez le dossier `MediCab` et double-cliquez sur **`INSTALLER.bat`**.
   - Si Windows affiche « Windows a protégé votre ordinateur », cliquez sur **Informations complémentaires**, puis **Exécuter quand même**.
2. Si **Node.js** est absent, l'installateur propose de l'installer : répondez **O**. Fermez ensuite la fenêtre et relancez `INSTALLER.bat`.
3. Répondez aux questions : nom du cabinet, médecin, ville, téléphone, email de connexion, puis **mot de passe administrateur** (8 caractères minimum). Notez-le en lieu sûr.
4. Quand l'installateur demande d'autoriser les appareils du wifi, répondez **O** et acceptez la fenêtre Windows. Cela permet aux téléphones et tablettes du cabinet de se connecter.
5. À la fin, MediCab s'ouvre dans le navigateur. Une icône **MediCab** est placée sur le Bureau.

## 3. Au quotidien
- MediCab **démarre tout seul** à l'ouverture de Windows. Il suffit d'ouvrir l'icône **MediCab** du Bureau.
- S'il ne répond pas, double-cliquez sur **`demarrer.bat`** dans le dossier MediCab.
- Pour l'arrêter, utilisez **`arreter.bat`**. C'est rarement utile.

## 4. Premiers réglages (menu **Paramètres**)
1. Complétez l'en-tête des ordonnances : adresse, INPE, spécialité.
2. Créez un compte pour la secrétaire : rôle **Secrétaire**. Elle ne voit pas les données médicales.
3. **Copie des sauvegardes** : indiquez un dossier sur une clé USB ou OneDrive, par exemple `E:\MediCab`. Une sauvegarde est faite chaque jour et copiée dans ce dossier.
4. **Accès téléphone** : scannez le QR code avec un téléphone connecté au **même wifi**. Dans le navigateur du téléphone, « Ajouter à l'écran d'accueil » installe l'application.

## 5. Problèmes fréquents
| Problème | Solution |
|---|---|
| Le téléphone ne se connecte pas | Même wifi que le PC ? Le réseau Windows doit être en mode **Privé** (Paramètres › Réseau et Internet). Relancez `INSTALLER.bat` pour autoriser le pare-feu. |
| « MediCab ne répond pas » | Lancez `demarrer.bat`. Si le problème persiste, envoyez le fichier `logs\medicab.log`. |
| Mot de passe oublié | Un autre administrateur peut le réinitialiser dans Paramètres › Utilisateurs. |
| Repartir de zéro après la période de test | Arrêtez MediCab (`arreter.bat`), supprimez `prisma\cabinet.db` et `prisma\.installe` puis relancez `INSTALLER.bat` : il redemande les informations du cabinet. **Toutes les données saisies sont effacées.** |
| Mise à jour de MediCab | Remplacez les fichiers du dossier **sans supprimer** `prisma\cabinet.db`, `.env` et `backups\`, puis relancez `INSTALLER.bat`. Les données sont conservées. |

**Important :** les données des patients sont dans `prisma\cabinet.db`, sur ce PC uniquement. Gardez la copie automatique des sauvegardes activée.
