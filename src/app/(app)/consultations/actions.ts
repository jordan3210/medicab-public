"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, num, int, date } from "@/lib/utils";
import { nextInvoiceNumber } from "../facturation/actions";

function rxItems(fd: FormData) {
  const meds = fd.getAll("medication").map(String);
  const dos = fd.getAll("dosage").map(String), fr = fd.getAll("frequency").map(String), du = fd.getAll("duration").map(String), ins = fd.getAll("instructions").map(String);
  return meds
    .map((m, i) => ({ medication: m.trim(), dosage: dos[i]?.trim() || null, frequency: fr[i]?.trim() || null, duration: du[i]?.trim() || null, instructions: ins[i]?.trim() || null }))
    .filter((x) => x.medication);
}

function consultData(fd: FormData) {
  return {
    date: date(fd, "date") ?? new Date(),
    reason: str(fd, "reason"), symptoms: str(fd, "symptoms"), examination: str(fd, "examination"),
    weight: num(fd, "weight"), height: num(fd, "height"), temperature: num(fd, "temperature"),
    bpSystolic: int(fd, "bpSystolic"), bpDiastolic: int(fd, "bpDiastolic"), pulse: int(fd, "pulse"), glycemia: num(fd, "glycemia"),
    diagnosis: str(fd, "diagnosis"), treatment: str(fd, "treatment"), notes: str(fd, "notes"),
    nextVisit: date(fd, "nextVisit"), fee: num(fd, "fee") ?? 0,
  };
}

export async function createConsultation(fd: FormData) {
  const u = await requireUser("medical");
  const patientId = str(fd, "patientId");
  if (!patientId) throw new Error("Patient requis");
  const appointmentId = str(fd, "appointmentId");
  const data = consultData(fd);
  const items = rxItems(fd);

  const c = await db.consultation.create({ data: { ...data, patientId, appointmentId, createdById: u.uid } });
  if (items.length) await db.prescription.create({ data: { patientId, consultationId: c.id, date: data.date, notes: str(fd, "rxNotes"), items: { create: items } } });
  if (appointmentId) await db.appointment.update({ where: { id: appointmentId }, data: { status: "TERMINE" } });

  if (fd.get("createInvoice") && data.fee > 0) {
    const paidNow = !!fd.get("paidNow");
    await db.invoice.create({
      data: {
        number: await nextInvoiceNumber(), patientId, consultationId: c.id, date: data.date, total: data.fee,
        paid: paidNow ? data.fee : 0, status: paidNow ? "PAYEE" : "IMPAYEE",
        items: { create: [{ description: str(fd, "reason") ? `Consultation — ${str(fd, "reason")}` : "Consultation", quantity: 1, unitPrice: data.fee }] },
        payments: paidNow ? { create: [{ amount: data.fee, method: str(fd, "method") ?? "Espèces", date: data.date }] } : undefined,
      },
    });
  }
  if (data.nextVisit) {
    const start = data.nextVisit;
    const appt = await db.appointment.create({ data: { patientId, start, end: new Date(start.getTime() + 20 * 60000), type: "Contrôle", reason: "Contrôle (programmé en consultation)" } });
    await audit("CREATION", "Rendez-vous", appt.id, "Contrôle programmé depuis la consultation");
  }
  await audit("CREATION", "Consultation", c.id, { patientId, motif: data.reason, diagnostic: data.diagnosis, medicaments: items.length });
  await audit("CREATION", "Consultation", patientId, `Consultation du ${data.date.toLocaleDateString("fr-FR")}`);
  revalidatePath(`/patients/${patientId}`);
  redirect(`/consultations/${c.id}`);
}

export async function updateConsultation(id: string, fd: FormData) {
  await requireUser("medical");
  const data = consultData(fd);
  const items = rxItems(fd);
  const c = await db.consultation.update({ where: { id }, data, include: { prescriptions: true } });
  // Remplace l'ordonnance principale
  const main = c.prescriptions[0];
  if (main) {
    await db.prescriptionItem.deleteMany({ where: { prescriptionId: main.id } });
    if (items.length) await db.prescription.update({ where: { id: main.id }, data: { notes: str(fd, "rxNotes"), items: { create: items } } });
    else await db.prescription.delete({ where: { id: main.id } });
  } else if (items.length) {
    await db.prescription.create({ data: { patientId: c.patientId, consultationId: id, date: c.date, notes: str(fd, "rxNotes"), items: { create: items } } });
  }
  await audit("MODIFICATION", "Consultation", id, { patientId: c.patientId, diagnostic: data.diagnosis });
  redirect(`/consultations/${id}`);
}

export async function deleteConsultation(id: string) {
  await requireUser("admin");
  const c = await db.consultation.delete({ where: { id } });
  await audit("SUPPRESSION", "Consultation", id, { patientId: c.patientId, date: c.date });
  redirect(`/patients/${c.patientId}?tab=consultations`);
}
