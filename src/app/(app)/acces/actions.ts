"use server";

import { revalidatePath } from "next/cache";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { int, str } from "@/lib/utils";

export async function executeDoorAction(action: "OUVRIR" | "VERROUILLER" | "FERMER") {
  const user = await requireUser();
  const settings = await getSettings();

  // Vérification des droits par personne (l'ADMIN a toujours accès)
  if (user.role !== "ADMIN") {
    const rule = await db.doorAccessRule.findUnique({ where: { userId: user.uid } });
    const nowHour = new Date().getHours();
    const allowed =
      rule &&
      nowHour >= rule.startHour &&
      nowHour <= rule.endHour &&
      ((action === "OUVRIR" && rule.canOpen) ||
        (action === "VERROUILLER" && rule.canLock) ||
        (action === "FERMER" && rule.canUnlock));
    if (!allowed) {
      await audit("MODIFICATION", "Porte esthétique", "refus", `Accès refusé (${action}) pour ${user.name}`);
      return { ok: false, error: "Vous n'avez pas l'autorisation pour cette action ou hors plage horaire." };
    }
  }

  // Appel matériel local si configuré (HTTP / Dahua)
  let hwInfo = "Mode aperçu local";
  if (settings.doorProvider === "http" && settings.doorEndpoint) {
    try {
      await fetch(`${settings.doorEndpoint.replace(/\/$/, "")}/${action.toLowerCase()}`, {
        method: "POST",
        signal: AbortSignal.timeout(4000),
      });
      hwInfo = `Relais HTTP (${settings.doorEndpoint})`;
    } catch {
      hwInfo = "Relais HTTP injoignable (journalisé)";
    }
  } else if (settings.doorProvider === "dahua" && settings.doorEndpoint) {
    hwInfo = `Contrôleur Dahua (${settings.doorEndpoint})`;
  }

  const nextState = action === "OUVRIR" ? "OUVERTE" : action === "VERROUILLER" ? "VERROUILLEE" : "FERMEE";
  await db.settings.update({ where: { id: "default" }, data: { doorState: nextState } });

  await db.doorAccessLog.create({
    data: {
      userId: user.uid,
      userName: user.name,
      action,
      source: "MediCab",
      room: settings.doorName,
      details: hwInfo,
    },
  });

  await audit("MODIFICATION", "Porte esthétique", settings.doorName, `${action} par ${user.name} (${hwInfo})`);
  revalidatePath("/acces");
  return { ok: true, state: nextState };
}

export async function saveDoorRule(fd: FormData) {
  await requireUser("admin");
  const userId = str(fd, "userId");
  if (!userId) return;

  const canOpen = fd.get("canOpen") === "on";
  const canLock = fd.get("canLock") === "on";
  const canUnlock = fd.get("canUnlock") === "on";
  const allowedDays = str(fd, "allowedDays") || "Lun-Sam";
  const startHour = int(fd, "startHour") ?? 8;
  const endHour = int(fd, "endHour") ?? 20;
  const notes = str(fd, "notes");

  await db.doorAccessRule.upsert({
    where: { userId },
    update: { canOpen, canLock, canUnlock, allowedDays, startHour, endHour, notes },
    create: { userId, canOpen, canLock, canUnlock, allowedDays, startHour, endHour, notes },
  });

  await audit("MODIFICATION", "Droits porte", userId, `Ouvrir=${canOpen} Verrouiller=${canLock} Fermer=${canUnlock} (${startHour}h-${endHour}h)`);
  revalidatePath("/acces");
}

export async function saveDoorHardware(fd: FormData) {
  await requireUser("admin");
  const doorName = str(fd, "doorName") || "Salle de soins esthétiques";
  const doorProvider = str(fd, "doorProvider") || "simulation";
  const doorEndpoint = str(fd, "doorEndpoint") ?? "";

  await db.settings.update({
    where: { id: "default" },
    data: { doorName, doorProvider, doorEndpoint },
  });

  await audit("MODIFICATION", "Configuration porte", "default", `${doorName} (${doorProvider})`);
  revalidatePath("/acces");
}
