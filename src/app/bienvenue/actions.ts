"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { createDemoData, wipeClinicData } from "@/lib/demo";
import { writeBackup } from "@/lib/backups";

/** Charge le cabinet fictif (uniquement si la base ne contient encore aucun patient) */
export async function startDemo() {
  const user = await requireUser("admin");
  if ((await db.patient.count()) === 0) {
    await createDemoData(db, user.uid);
    await db.settings.update({ where: { id: "default" }, data: { demoMode: true, onboarded: true, tourDone: false } });
    await audit("CREATION", "Système", "default", "Mode découverte : cabinet fictif chargé");
  } else {
    await db.settings.update({ where: { id: "default" }, data: { onboarded: true } });
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/** Commencer directement avec le vrai cabinet */
export async function startReal() {
  await requireUser("admin");
  await db.settings.update({ where: { id: "default" }, data: { onboarded: true, demoMode: false, tourDone: false } });
  await audit("MODIFICATION", "Système", "default", "Premier lancement : démarrage avec le vrai cabinet");
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/** Quitte le mode découverte : sauvegarde, puis efface toutes les données fictives (et tout ce qui a été saisi pendant l'essai) */
export async function endDemo() {
  await requireUser("admin");
  const s = await db.settings.findUnique({ where: { id: "default" } });
  if (!s?.demoMode) redirect("/dashboard");
  await writeBackup("avant-fin-decouverte");
  await wipeClinicData(db);
  await db.settings.update({ where: { id: "default" }, data: { demoMode: false, tourDone: false } });
  await audit("SUPPRESSION", "Système", "default", "Fin du mode découverte : données fictives effacées (sauvegarde faite avant)");
  revalidatePath("/", "layout");
  redirect("/dashboard?nouveau=1");
}

export async function finishTour() {
  await requireUser();
  await db.settings.update({ where: { id: "default" }, data: { tourDone: true } });
  revalidatePath("/dashboard");
}
