"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str } from "@/lib/utils";

export async function sendCabinetAlert(fd: FormData) {
  const user = await requireUser();
  const category = str(fd, "category") || "MESSAGE";
  const title = str(fd, "title");
  const body = str(fd, "body") ?? "";
  if (!title) return;

  const isDoc = user.role === "ADMIN" || user.role === "MEDECIN";
  const targetRole = str(fd, "targetRole") || (isDoc ? "ASSISTANTE" : "MEDECIN");
  const priority =
    category === "URGENCE"
      ? "URGENTE"
      : category === "DELEGUE_MEDICAL" || category === "NOUVEAU_PATIENT"
        ? "HAUTE"
        : "NORMALE";

  const msg = await db.internalMessage.create({
    data: {
      senderId: user.uid,
      senderName: user.name,
      senderRole: user.role,
      targetRole,
      category,
      priority,
      title,
      body,
    },
  });

  await audit("CREATION", "Alerte accueil", msg.id, `[${category}] ${title}`);
  revalidatePath("/accueil");
}

export async function markPatientArrived(appointmentId: string) {
  const user = await requireUser();
  const appt = await db.appointment.findUnique({
    where: { id: appointmentId },
    include: { patient: { select: { firstName: true, lastName: true } } },
  });
  if (!appt) return;

  await db.appointment.update({ where: { id: appointmentId }, data: { status: "ARRIVE" } });
  const fullName = `${appt.patient.firstName} ${appt.patient.lastName}`;
  await db.internalMessage.create({
    data: {
      senderId: user.uid,
      senderName: user.name,
      senderRole: user.role,
      targetRole: "MEDECIN",
      category: "NOUVEAU_PATIENT",
      priority: "HAUTE",
      title: `Arrivée patient : ${fullName}`,
      body: `RDV ${appt.type} prévu à ${appt.start.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} — installé en salle d'attente.`,
    },
  });

  await audit("MODIFICATION", "Rendez-vous", appointmentId, `Patient arrivé signalé : ${fullName}`);
  revalidatePath("/accueil");
  revalidatePath("/agenda");
  revalidatePath("/dashboard");
}

export async function replyAlert(id: string, quickReply: string) {
  const user = await requireUser();
  const existing = await db.internalMessage.findUnique({ where: { id } });
  if (!existing) return;

  await db.internalMessage.update({
    where: { id },
    data: { readAt: new Date(), acknowledgedBy: user.name, quickReply },
  });

  if (existing.senderId && existing.senderId !== user.uid) {
    const replyTarget = existing.senderRole === "SECRETAIRE" ? "ASSISTANTE" : "MEDECIN";
    await db.internalMessage.create({
      data: {
        senderId: user.uid,
        senderName: user.name,
        senderRole: user.role,
        targetRole: replyTarget,
        category: "MESSAGE",
        priority: "HAUTE",
        title: `Réponse : ${quickReply}`,
        body: `Suite à « ${existing.title} »`,
      },
    });
  }
  revalidatePath("/accueil");
}
