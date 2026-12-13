// Utilisable côté edge (middleware) et serveur
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "medicab_session";
export type SessionPayload = { uid: string; name: string; role: string; email: string };

function key() {
  return new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");
}

export async function signSession(p: SessionPayload) {
  return new SignJWT(p).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("12h").sign(key());
}

export async function verifySession(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
