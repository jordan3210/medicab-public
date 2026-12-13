"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, int, date, fullName } from "@/lib/utils";

async function apptData(fd: FormData) {
  const s = await getSettings();
  const start = date(fd, "start");
  if (!start) throw new Error("Date requise");
  const dur = int(fd, "duration") ?? s.slotMinutes;
  return { start, end: new Date(start.getTime() + dur * 60000), type: str(fd, "type") ?? "Consultation", reason: str(fd, "reason"), notes: str(fd, "notes") };
}

export async function createAppointment(fd: FormData) {
  await requireUser();
  let patientId = str(fd, "patientId");
  // Création rapide d'un nouveau patient depuis la prise de RDV
  if (!patientId && str(fd, "newLastName")) {
    const { nextFileNumber } = await import("../patients/actions");
    const p = await db.patient.create({
      data: { fileNumber: await nextFileNumber(), lastName: str(fd, "newLastName")!, firstName: str(fd, "newFirstName") ?? "", phone: str(fd, "newPhone"), gender: str(fd, "newGender") ?? "F" },
    });
    await audit("CREATION", "Patient", p.id, `${fullName(p)} (création rapide depuis l'agenda)`);
    patientId = p.id;
  }
  if (!patientId) throw new Error("Patient requis");
  const data = await apptData(fd);
  const a = await db.appointment.create({ data: { ...data, patientId, status: str(fd, "status") ?? "PLANIFIE" }, include: { patient: true } });
  await audit("CREATION", "Rendez-vous", a.id, `${fullName(a.patient)} le ${a.start.toLocaleString("fr-FR")}`);
  await audit("CREATION", "Rendez-vous", patientId, `RDV le ${a.start.toLocaleString("fr-FR")}`);
  revalidatePath("/agenda");
  redirect(`/agenda?date=${data.start.toISOString().slice(0, 10)}`);
}

export async function updateAppointment(id: string, fd: FormData) {
  await requireUser();
  const data = await apptData(fd);
  const a = await db.appointment.update({ where: { id }, data: { ...data, status: str(fd, "status") ?? undefined, reminderSent: false } });
  await audit("MODIFICATION", "Rendez-vous", id, `Déplacé/modifié : ${a.start.toLocaleString("fr-FR")}`);
  revalidatePath("/agenda");
  redirect(`/agenda/${id}`);
}

export async function setAppointmentStatus(id: string, status: string) {
  await requireUser();
  const a = await db.appointment.update({ where: { id }, data: { status } });
  await audit("MODIFICATION", "Rendez-vous", id, `Statut → ${status}`);
  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  revalidatePath(`/agenda/${a.id}`);
}

export async function markReminderSent(id: string) {
  await requireUser();
  await db.appointment.update({ where: { id }, data: { reminderSent: true, reminderSentAt: new Date() } });
  await audit("MODIFICATION", "Rendez-vous", id, "Rappel envoyé au patient");
  revalidatePath("/rappels");
  revalidatePath(`/agenda/${id}`);
}

export async function deleteAppointment(id: string) {
  await requireUser();
  const a = await db.appointment.delete({ where: { id } });
  await audit("SUPPRESSION", "Rendez-vous", id, `RDV du ${a.start.toLocaleString("fr-FR")}`);
  revalidatePath("/agenda");
  redirect(`/agenda?date=${a.start.toISOString().slice(0, 10)}`);
}
