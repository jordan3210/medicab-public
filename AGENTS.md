# Instructions pour les agents IA (Antigravity, Claude Code, Cursor…)

Projet : **MediCab**, logiciel de gestion de cabinet médical. Interface et contenus **en français**, devise par défaut MAD (Maroc).

## Stack
Next.js 15 App Router + Server Actions, React 19, TypeScript strict, Prisma 6 (SQLite), Tailwind CSS 4.

## Conventions
- Un module = un dossier dans `src/app/(app)/<module>/` avec `page.tsx` (Server Component) et `actions.ts` (`"use server"`).
- Chaque action serveur commence par `await requireUser()` ou `requireUser("medical" | "admin" | "data")` (voir `src/lib/auth.ts`).
- Chaque création / modification / suppression appelle `audit(action, entité, id, détails)` (`src/lib/audit.ts`) : l'historisation est une exigence métier.
- Lecture des formulaires avec les helpers `str`, `num`, `int`, `date` de `src/lib/utils.ts`.
- Next 15 : `params` et `searchParams` sont des Promises (`await params`).
- Tailwind 4 : les classes maison (`card`, `btn-primary`, `input`…) sont déclarées avec `@utility` dans `src/app/globals.css`.
- Les données médicales (antécédents, consultations, ordonnances) ne doivent jamais être visibles par le rôle `SECRETAIRE`.
- Nouveau modèle Prisma → l'ajouter aussi à `BACKUP_TABLES` dans `src/lib/exporter.ts` (ordre des dépendances). Exception : `Backup` (les sauvegardes elles-mêmes).
- Deux modes : **web** (Render + Neon PostgreSQL, `IS_WEB` dans `src/lib/db.ts`) et **PC du cabinet** (SQLite). `schema.prisma` reste en SQLite ; `npm run build:web` le bascule en PostgreSQL sur l'hébergeur. Recherches texte : utiliser `like()` de `src/lib/db.ts` (insensible à la casse dans les deux modes).
- Identité visuelle « Majorelle » : jetons dans `src/app/globals.css` (brand = bleu Majorelle, nuit, porcelaine ; emerald/amber/rose réaccordés en menthe/safran/grenade). Titres en `font-display` (Bricolage Grotesque), texte en Atkinson Hyperlegible Next. Motif `Zellige` à utiliser avec parcimonie.

## Mise en ligne
Voir `DEPLOIEMENT.md` (Render + Neon, gratuit) et `render.yaml`.

## Vérifier
`npx tsc --noEmit` puis `npx next build`. Base de démo : `npm run db:reset` (admin@cabinet.ma / admin123).

## Pistes d'évolution
Envoi automatique des rappels (API WhatsApp Business / SMS), pièces jointes (analyses, radios), téléconsultation, application mobile native (Capacitor), multi-cabinets, statistiques avancées, signature électronique des ordonnances.
