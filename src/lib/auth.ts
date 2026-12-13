import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./session";

export const ROLES = { ADMIN: "Administrateur", MEDECIN: "Médecin", SECRETAIRE: "Secrétaire" } as const;

/** Permissions par module */
const PERMS: Record<string, string[]> = {
  medical: ["ADMIN", "MEDECIN"], // consultations, ordonnances, antécédents détaillés
  admin: ["ADMIN"], // utilisateurs, paramètres, restauration
  data: ["ADMIN", "MEDECIN"], // export / import
};

export async function getUser(): Promise<SessionPayload | null> {
  const c = await cookies();
  return verifySession(c.get(SESSION_COOKIE)?.value);
}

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
