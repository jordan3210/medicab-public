# Mettre MediCab en ligne (gratuit)

## Ce qui est en place (15/12/2026) : Netlify + Neon
- Adresse : **https://medicab-cabinet.netlify.app** (projet Netlify `medicab-cabinet`, équipe jordan3210, offre gratuite, sans carte, pas de mise en veille).
- Base : Neon, projet `medicab` (Francfort), connexion directe. Variables Netlify : `DATABASE_URL`, `AUTH_SECRET`, `PUBLIC_URL`, `APP_TZ` (les fonctions Netlify refusent `TZ`, l'heure du Maroc est fixée dans `src/lib/db.ts`).
- Visibilité du projet Netlify : **Public** (MediCab a sa propre connexion). Au premier accès, l'écran « Créez votre compte » crée l'administrateur.
- Mettre à jour : depuis un clone propre du dépôt (pas le dossier de travail : `build:web` bascule `schema.prisma` en PostgreSQL), `npx netlify link` puis `npx netlify deploy --build --prod`.
- Tester sans toucher au vrai cabinet : `npx netlify deploy --build --context deploy-preview --alias test` publie sur `https://test--medicab-cabinet.netlify.app`, reliée à la branche Neon `test` (variables `DATABASE_URL` et `MEDICAB_ENV=test` du contexte deploy-preview). `/api/sante` indique `env` : `prod` ou `test`. La branche Neon `test` s'efface seule après 1 jour : en recréer une avant un nouvel essai.
- Fonctions Netlify aux États-Unis (région non modifiable en gratuit), base à Francfort : ~0,7 à 1,4 s par page. Toujours écrire par lots (`createMany`) plutôt qu'en boucle.
- Pourquoi pas Render : Render exige une carte bancaire (vérification), même pour l'offre gratuite. La procédure Render ci-dessous reste valable si une carte est ajoutée.
- Dépôts : `jordan3210/medicab` (privé, référence) et `jordan3210/medicab-public` (copie publique).

# Ancienne procédure : Render + Neon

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
