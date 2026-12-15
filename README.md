# MediCab — Gestion de cabinet médical

Application web complète (utilisable aussi sur téléphone et tablette, installable comme une application) pour gérer un cabinet médical.

## Fonctionnalités

| Module | Contenu |
|---|---|
| **Tableau de bord** | RDV du jour, salle d'attente, encaissements du mois, impayés, rappels, alertes stock, graphiques (CA 12 mois, consultations 30 j, couverture patients) |
| **Patients** | Dossier complet : identité, CIN, couverture (CNSS, CNOPS, AMO…), allergies, antécédents, traitement, évolution des constantes, historique de toutes les actions |
| **Agenda** | Vues jour / semaine / liste, clic sur un créneau = nouveau RDV, création rapide de patient, statuts (planifié, confirmé, en salle d'attente, terminé, annulé, absent) |
| **Consultations** | Constantes (poids, taille, IMC auto, TA, pouls, T°, glycémie), examen, diagnostic, **ordonnance** avec autocomplétion des médicaments, facture automatique, prochain contrôle → RDV automatique |
| **Impressions** | Ordonnance, certificat médical (repos / aptitude / présence), facture-reçu, à l'en-tête du cabinet |
| **Facturation** | Factures multi-lignes, actes prédéfinis, paiements partiels, modes de paiement, suivi des impayés |
| **Stock** | Produits, seuils d'alerte, péremption & lots, entrées / sorties / inventaire, valorisation, journal des mouvements |
| **Rappels** | Rappels de RDV aux patients via **WhatsApp / SMS** en un clic (message personnalisable), tâches internes du cabinet |
| **Historique** | Journal d'audit complet : qui a fait quoi et quand, filtrable et exportable |
| **Import / Export** | Export Excel / CSV / JSON de toutes les données ; import patients et stock depuis Excel ou CSV (modèles fournis, dédoublonnage) |
| **Sauvegardes** | Sauvegarde automatique quotidienne (30 conservées), avant chaque import/restauration, téléchargement manuel, restauration complète |
| **Utilisateurs & rôles** | Administrateur, Médecin, Secrétaire (la secrétaire ne voit pas les données médicales) |

## En ligne (recommandé)

MediCab fonctionne comme un service web : voir [DEPLOIEMENT.md](DEPLOIEMENT.md) (Render + Neon, gratuit, sans carte bancaire). Sur Android, il s'installe comme une application (APK ou « Ajouter à l'écran d'accueil »).

## Démarrage rapide (Windows)

Prérequis : [Node.js](https://nodejs.org) 20 ou plus récent.

```powershell
npm install
npm run setup      # crée la base et charge des données de démonstration
npm run dev        # http://localhost:3000
```

**Installation au cabinet (base vide, démarrage automatique, accès wifi)** : double-clic sur **`INSTALLER.bat`** — voir [GUIDE-INSTALLATION.md](GUIDE-INSTALLATION.md). Ensuite `demarrer.bat` / `arreter.bat`.

**Comptes de démonstration :**
- Administrateur : `admin@cabinet.ma` / `admin123`
- Secrétaire : `secretariat@cabinet.ma` / `secret123`

> ⚠️ Avant d'utiliser avec de vrais patients : changez les mots de passe (Paramètres → Utilisateurs), renseignez les informations du cabinet, puis videz les données de démo avec `$env:FORCE=1; npm run db:empty` (par sécurité, `db:empty` refuse d'effacer une base contenant des patients sans `FORCE=1`).

## Utilisation sur téléphone / tablette

1. Lancez MediCab sur le PC du cabinet (`demarrer.bat`).
2. Sur le téléphone, connecté au **même wifi**, scannez le QR code de **Paramètres › Accès depuis un téléphone** (ou ouvrez `http://<IP-du-PC>:3000`).
3. Menu du navigateur → **« Ajouter à l'écran d'accueil »** : MediCab s'installe comme une application.

Pour un accès depuis l'extérieur du cabinet, hébergez-le sur un serveur (VPS) avec HTTPS — voir ci-dessous.

## Déploiement sur serveur (Docker)

```bash
cp .env.example .env    # puis mettez une longue chaîne aléatoire dans AUTH_SECRET
docker compose up -d --build
```

Les données (base SQLite + sauvegardes) sont dans le volume `./data`. Placez un reverse proxy HTTPS (Caddy, Nginx, Traefik) devant le port 3000.
Pour passer à PostgreSQL : dans `prisma/schema.prisma`, remplacez `provider = "sqlite"` par `"postgresql"`, puis changez `DATABASE_URL`.

## Commandes utiles

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build && npm start` | Production |
| `npm run setup` | Crée la base + données de démo |
| `npm run db:reset` | Réinitialise la base avec les données de démo |
| `npm run db:empty` | Base vide (garde seulement un compte admin à configurer) |

## Architecture

- **Next.js 15** (App Router, Server Actions) + **React 19** + **TypeScript**
- **Prisma 6** + **SQLite** (fichier `prisma/cabinet.db`), compatible PostgreSQL
- **Tailwind CSS 4**, **Recharts**, **ExcelJS**, **PapaParse**
- Authentification par cookie JWT signé (`jose`), mots de passe hachés (`bcrypt`)
- PWA : `public/manifest.webmanifest` + `public/sw.js` (aucune donnée médicale mise en cache)

```
prisma/          schéma de la base + données de démo
src/app/(app)/   pages de l'application (un dossier par module, actions.ts = logique serveur)
src/app/impression/  documents imprimables
src/app/api/     export, import, sauvegarde, recherche
src/lib/         base, auth, audit, export, sauvegardes, utilitaires
src/components/  composants partagés
```

## Données de santé — bonnes pratiques

Les données de santé sont sensibles (au Maroc : loi 09-08, CNDP). Conseils :
- PC du cabinet protégé par mot de passe, disque chiffré (BitLocker) si possible ;
- une copie de sauvegarde régulière hors du cabinet (clé USB chiffrée ou cloud chiffré) ;
- un compte par personne (l'historique trace chaque action) ;
- HTTPS obligatoire si l'application est accessible depuis Internet.
