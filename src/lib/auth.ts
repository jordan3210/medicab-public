import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "./db";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./session";

export const ROLES = { ADMIN: "Administrateur", MEDECIN: "Médecin", SECRETAIRE: "Secrétaire" } as const;

/** Permissions par module */
const PERMS: Record<string, string[]> = {
  medical: ["ADMIN", "MEDECIN"], // consultations, ordonnances, antécédents détaillés
  admin: ["ADMIN"], // utilisateurs, paramètres, restauration
  data: ["ADMIN", "MEDECIN"], // export / import
};

/**
 * Utilisateur connecté. La signature du cookie ne suffit pas : on vérifie aussi en base que le compte
 * existe toujours et est actif (un compte désactivé perd l'accès tout de suite), et on prend son rôle actuel.
 * `cache` : une seule lecture en base par requête, même si plusieurs composants appellent getUser().
 */
export const getUser = cache(async (): Promise<SessionPayload | null> => {
  const c = await cookies();
  const s = await verifySession(c.get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const u = await db.user.findUnique({ where: { id: s.uid }, select: { active: true, role: true, name: true, email: true } });
  if (!u || !u.active) return null;
  return { uid: s.uid, name: u.name, role: u.role, email: u.email };
});

export async function requireUser(perm?: keyof typeof PERMS | string) {
  const u = await getUser();
  if (!u) redirect("/login");
  if (perm && !can(u.role, perm)) redirect("/dashboard?refus=1");
  return u;
}

export function can(role: string, perm: string) {
  const allowed = PERMS[perm];
  return !allowed || allowed.includes(role);
}
