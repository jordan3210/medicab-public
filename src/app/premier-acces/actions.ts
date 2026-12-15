"use server";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, signSession } from "@/lib/session";

/** Crée le tout premier compte (administrateur). Refusé dès qu'un compte existe. */
export async function createFirstAccount(_: unknown, fd: FormData) {
  if ((await db.user.count()) > 0) redirect("/login");
  const name = String(fd.get("name") || "").trim();
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const confirm = String(fd.get("confirm") || "");
  const cabinetName = String(fd.get("cabinetName") || "").trim();
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Indiquez votre nom et une adresse email valide." };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };
  if (password !== confirm) return { error: "Les deux mots de passe ne sont pas identiques." };

  const user = await db.$transaction(async (tx) => {
    if ((await tx.user.count()) > 0) return null;
    await tx.settings.upsert({
      where: { id: "default" },
      create: { id: "default", cabinetName: cabinetName || "Cabinet médical", doctorName: name },
      update: { cabinetName: cabinetName || undefined, doctorName: name },
    });
    const u = await tx.user.create({ data: { name, email, role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) } });
    await tx.auditLog.create({ data: { userId: u.id, userName: u.name, action: "CREATION", entity: "Utilisateur", entityId: u.id, details: "Premier accès : compte administrateur créé" } });
    return u;
  });
  if (!user) redirect("/login");

  const h = await headers();
  (await cookies()).set(SESSION_COOKIE, await signSession({ uid: user.id, name: user.name, role: user.role, email: user.email }), {
    httpOnly: true, sameSite: "lax", secure: h.get("x-forwarded-proto") === "https", path: "/", maxAge: 60 * 60 * 12,
  });
  redirect("/bienvenue");
}
