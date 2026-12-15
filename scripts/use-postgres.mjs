// Bascule le schéma Prisma de SQLite (PC du cabinet, développement) vers PostgreSQL (service web : Neon).
// Lancé uniquement par « npm run build:web » sur l'hébergeur ; ne touche à rien si DATABASE_URL n'est pas PostgreSQL.
import fs from "fs";
const url = process.env.DATABASE_URL ?? "";
if (!url.startsWith("postgres")) {
  console.error("DATABASE_URL doit être une adresse PostgreSQL (postgresql://…) pour le service web.");
  process.exit(1);
}
const f = new URL("../prisma/schema.prisma", import.meta.url);
const s = fs.readFileSync(f, "utf8");
const out = s.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');
fs.writeFileSync(f, out);
console.log(out === s ? "Schéma déjà en PostgreSQL" : "Schéma Prisma basculé en PostgreSQL");
