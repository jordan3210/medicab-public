# Mettre MediCab en ligne (gratuit) : Render + Neon

Résultat : une adresse du type `https://medicab-xxxx.onrender.com`, que Ghizlane ouvre sur l'ordinateur ou le téléphone.
Temps : environ 20 minutes, une seule fois. Aucune carte bancaire.

## 1. Le code sur GitHub (5 min)
1. Créez un compte sur [github.com](https://github.com/signup), ou connectez-vous.
2. Cliquez sur **New repository**. Nom : `medicab`, visibilité : **Private**. Ne cochez rien d'autre, puis cliquez sur **Create repository**.
3. Copiez l'adresse du dépôt, par exemple `https://github.com/votre-nom/medicab.git`, et donnez-la à Claude : il envoie le code. Une fenêtre GitHub peut s'ouvrir pour autoriser l'envoi ; acceptez-la.

## 2. La base de données sur Neon (5 min)
1. Créez un compte sur [neon.com](https://neon.com), avec « Continue with GitHub » pour aller plus vite.
2. Créez un projet. Nom : `medicab`, région : **AWS Europe (Frankfurt)**, la plus proche du Maroc.
3. Sur le tableau de bord du projet, cliquez sur **Connect** et copiez l'adresse qui commence par `postgresql://…`.
   Gardez-la pour l'étape 3. **Ne la publiez nulle part** : elle donne accès aux données.

## 3. Le site sur Render (5 min)
1. Créez un compte sur [render.com](https://render.com) avec « GitHub », et autorisez l'accès au dépôt `medicab`.
2. Cliquez sur **New › Blueprint**, puis choisissez le dépôt `medicab`. Render lit le fichier `render.yaml`.
3. Render demande `DATABASE_URL` : collez l'adresse Neon de l'étape 2. La clé secrète `AUTH_SECRET` est générée automatiquement.
4. Cliquez sur **Apply**. La première mise en ligne prend environ 5 minutes. L'adresse du site s'affiche en haut de la page du service.
5. Donnez cette adresse à Claude : il crée le compte de Ghizlane, vérifie le site, prépare l'application Android (APK) et le mail.

## 4. Garder MediCab réveillé (2 min, conseillé)
En version gratuite, Render met le site en veille après 15 minutes sans visite. La visite suivante prend alors 30 à 60 secondes.
1. Créez un compte sur [cron-job.org](https://cron-job.org), gratuit.
2. **Create cronjob**. Adresse : `https://VOTRE-ADRESSE.onrender.com/api/sante`, toutes les **10 minutes**, de 7 h à 22 h (heure du Maroc).

## Sauvegardes et sécurité
- Une sauvegarde est faite automatiquement chaque jour, dans la base (les 14 dernières sont conservées). Neon garde aussi son propre historique.
- Dans **Import / Export**, « Télécharger une sauvegarde complète » enregistre une copie sur l'ordinateur. Faites-le de temps en temps.
- La connexion est chiffrée (HTTPS). Après 5 mots de passe faux, la connexion est bloquée 15 minutes.
- Données de santé : au Maroc, leur traitement relève de la loi 09-08 (CNDP). Pour une utilisation durable, pensez à la déclaration auprès de la CNDP.

## Mises à jour
Chaque nouvelle version envoyée sur GitHub est mise en ligne automatiquement par Render. Les données de Neon ne sont pas touchées.
