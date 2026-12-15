"use server";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, signSession } from "@/lib/session";
import { isLocked, recordFailure, clearFailures } from "@/lib/ratelimit";

export async function login(_: unknown, fd: FormData) {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const minutes = Math.max(isLocked(email), isLocked(ip));
  if (minutes) return { error: `Trop d'essais. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.` };
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    recordFailure(email);
    recordFailure(ip);
    return { error: "Email ou mot de passe incorrect" };
  }
  clearFailures(email);
  const token = await signSession({ uid: user.id, name: user.name, role: user.role, email: user.email });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Sécurisé automatiquement derrière HTTPS (reverse proxy) ; reste utilisable en http sur le réseau local du cabinet
    secure: h.get("x-forwarded-proto") === "https",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await db.auditLog.create({ data: { userId: user.id, userName: user.name, action: "CONNEXION", entity: "Utilisateur", entityId: user.id } });
  redirect("/dashboard");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
