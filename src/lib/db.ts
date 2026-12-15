import { PrismaClient } from "@prisma/client";

// Heure du Maroc côté serveur (les fonctions Netlify tournent en UTC et refusent la variable TZ)
process.env.TZ = process.env.APP_TZ || "Africa/Casablanca";

const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = db;

/** Hébergement web (PostgreSQL) plutôt qu'installation locale (SQLite sur le PC du cabinet) */
export const IS_WEB = (process.env.DATABASE_URL ?? "").startsWith("postgres");

/** Adresse publique du service web (Render la fournit automatiquement) */
export const PUBLIC_URL = (process.env.PUBLIC_URL || process.env.URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");

/** Recherche « contient », insensible à la casse avec PostgreSQL comme avec SQLite */
export function like(value: string) {
  return (IS_WEB ? { contains: value, mode: "insensitive" } : { contains: value }) as { contains: string };
}

export async function getSettings() {
  return (
    (await db.settings.findUnique({ where: { id: "default" } })) ??
    (await db.settings.create({ data: { id: "default" } }))
  );
}
