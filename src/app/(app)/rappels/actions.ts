"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, date } from "@/lib/utils";

export async function createReminder(fd: FormData) {
  await requireUser();
  const r = await db.reminder.create({
    data: {
      title: str(fd, "title") ?? "Rappel", message: str(fd, "message"), dueDate: date(fd, "dueDate") ?? new Date(),
      channel: str(fd, "channel") ?? "INTERNE", patientId: str(fd, "patientId"),
    },
  });
  await audit("CREATION", "Rappel", r.id, r.title);
  revalidatePath("/rappels");
}

export async function setReminderStatus(id: string, status: string) {
  await requireUser();
  await db.reminder.update({ where: { id }, data: { status, doneAt: status === "A_FAIRE" ? null : new Date() } });
  await audit("MODIFICATION", "Rappel", id, `Statut → ${status}`);
  revalidatePath("/rappels");
}

export async function deleteReminder(id: string) {
  await requireUser();
  const r = await db.reminder.delete({ where: { id } });
  await audit("SUPPRESSION", "Rappel", id, r.title);
  revalidatePath("/rappels");
}
