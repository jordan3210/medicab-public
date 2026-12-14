"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, num, int } from "@/lib/utils";

export async function saveSettings(fd: FormData) {
  await requireUser("admin");
  const data = {
    cabinetName: str(fd, "cabinetName") ?? "Cabinet Médical", doctorName: str(fd, "doctorName") ?? "", specialty: str(fd, "specialty") ?? "",
    address: str(fd, "address") ?? "", city: str(fd, "city") ?? "", phone: str(fd, "phone") ?? "", email: str(fd, "email") ?? "", inpe: str(fd, "inpe") ?? "",
    currency: str(fd, "currency") ?? "MAD", consultationFee: num(fd, "consultationFee") ?? 0,
    openingHour: int(fd, "openingHour") ?? 9, closingHour: int(fd, "closingHour") ?? 18, slotMinutes: int(fd, "slotMinutes") ?? 20,
    reminderTemplate: str(fd, "reminderTemplate") ?? "", reminderHoursBefore: int(fd, "reminderHoursBefore") ?? 24,
    backupCopyDir: str(fd, "backupCopyDir") ?? "",
  };
  await db.settings.upsert({ where: { id: "default" }, update: data, create: { id: "default", ...data } });
  await audit("MODIFICATION", "Paramètres", "default", "Paramètres du cabinet mis à jour");
  revalidatePath("/", "layout");
}

export async function createUser(fd: FormData) {
  await requireUser("admin");
  const email = (str(fd, "email") ?? "").toLowerCase();
  const password = str(fd, "password") ?? "";
  if (!email || password.length < 6) throw new Error("Email et mot de passe (6 caractères min.) requis");
  const u = await db.user.create({ data: { name: str(fd, "name") ?? email, email, role: str(fd, "role") ?? "SECRETAIRE", passwordHash: await bcrypt.hash(password, 10) } });
  await audit("CREATION", "Utilisateur", u.id, `${u.name} (${u.role})`);
  revalidatePath("/parametres");
}

export async function toggleUser(id: string) {
  const me = await requireUser("admin");
  if (me.uid === id) return;
  const u = await db.user.findUniqueOrThrow({ where: { id } });
  await db.user.update({ where: { id }, data: { active: !u.active } });
  await audit("MODIFICATION", "Utilisateur", id, `${u.name} ${u.active ? "désactivé" : "activé"}`);
  revalidatePath("/parametres");
}

export async function resetPassword(id: string, fd: FormData) {
  await requireUser("admin");
  const password = str(fd, "password") ?? "";
  if (password.length < 6) return;
  const u = await db.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  await audit("MODIFICATION", "Utilisateur", id, `Mot de passe réinitialisé pour ${u.name}`);
  revalidatePath("/parametres");
}

export async function changeOwnPassword(_: unknown, fd: FormData) {
  const me = await requireUser();
  const u = await db.user.findUniqueOrThrow({ where: { id: me.uid } });
  if (!(await bcrypt.compare(String(fd.get("current") ?? ""), u.passwordHash))) return { error: "Mot de passe actuel incorrect" };
  const next = String(fd.get("next") ?? "");
  if (next.length < 6) return { error: "6 caractères minimum" };
  if (next !== String(fd.get("confirm") ?? "")) return { error: "La confirmation ne correspond pas" };
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  await audit("MODIFICATION", "Utilisateur", u.id, "Changement de son mot de passe");
  return { ok: "Mot de passe modifié ✓" };
}
