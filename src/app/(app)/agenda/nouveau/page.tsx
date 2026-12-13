import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { inputDateTime } from "@/lib/utils";
import AppointmentForm from "../AppointmentForm";
import { createAppointment } from "../actions";

export default async function NewAppointment({ searchParams }: { searchParams: Promise<{ patientId?: string; start?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const s = await getSettings();
  const patient = sp.patientId ? await db.patient.findUnique({ where: { id: sp.patientId }, select: { id: true, firstName: true, lastName: true, fileNumber: true, phone: true } }) : null;
  let start = sp.start ? new Date(sp.start) : new Date();
  if (!sp.start) { start.setMinutes(Math.ceil(start.getMinutes() / s.slotMinutes) * s.slotMinutes, 0, 0); }
  if (isNaN(start.getTime())) start = new Date();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Nouveau rendez-vous" />
      <AppointmentForm action={createAppointment} patient={patient} start={inputDateTime(start)} duration={s.slotMinutes} cancelHref="/agenda" />
    </div>
  );
}
