import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { inputDateTime } from "@/lib/utils";
import ConsultationForm from "../ConsultationForm";
import { createConsultation } from "../actions";

export default async function NewConsultation({ searchParams }: { searchParams: Promise<{ patientId?: string; appointmentId?: string }> }) {
  await requireUser("medical");
  const sp = await searchParams;
  const s = await getSettings();
  const patient = sp.patientId ? await db.patient.findUnique({ where: { id: sp.patientId }, select: { id: true, firstName: true, lastName: true, fileNumber: true, phone: true, allergies: true } }) : null;
  const appt = sp.appointmentId ? await db.appointment.findUnique({ where: { id: sp.appointmentId } }) : null;
  const meds = await db.prescriptionItem.findMany({ distinct: ["medication"], select: { medication: true }, take: 500 });
  return (
    <div className="max-w-6xl">
      <PageHeader title="Nouvelle consultation" subtitle={patient?.allergies ? <span className="text-rose-600 font-medium">⚠ Allergies : {patient.allergies}</span> : undefined} />
      <ConsultationForm
        action={createConsultation} patient={patient} appointmentId={appt?.id} fee={s.consultationFee} currency={s.currency}
        medList={meds.map((m) => m.medication)} initial={{ date: inputDateTime(new Date()), reason: appt?.reason ?? "" }}
        cancelHref={patient ? `/patients/${patient.id}` : "/consultations"}
      />
    </div>
  );
}
