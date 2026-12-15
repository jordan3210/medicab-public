import Link from "next/link";
import { notFound } from "next/navigation";
import { Stethoscope, Trash2, MessageCircle, Phone, CheckCircle2, User } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, Badge, Section, Info } from "@/components/ui";
import ConfirmButton from "@/components/ConfirmButton";
import { APPT_STATUS, fmtDateTime, fullName, inputDateTime, waLink, cn } from "@/lib/utils";
import { reminderMessage } from "@/lib/reminders";
import AppointmentForm from "../AppointmentForm";
import { updateAppointment, setAppointmentStatus, deleteAppointment, markReminderSent } from "../actions";

export default async function AppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const s = await getSettings();
  const a = await db.appointment.findUnique({ where: { id }, include: { patient: true, consultation: true } });
  if (!a) notFound();
  const msg = reminderMessage(s, a);
  const wa = waLink(a.patient.phone, msg, s.demoMode);
  const duration = Math.round((a.end.getTime() - a.start.getTime()) / 60000);

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title={`RDV — ${fullName(a.patient)}`}
        subtitle={<span className="flex items-center gap-2">{fmtDateTime(a.start)} · {duration} min <Badge cls={APPT_STATUS[a.status]?.cls}>{APPT_STATUS[a.status]?.label}</Badge></span>}
        actions={<>
          <Link href={`/patients/${a.patientId}`} className="btn-secondary"><User size={16} />Dossier</Link>
          {a.consultation ? <Link href={`/consultations/${a.consultation.id}`} className="btn-secondary"><Stethoscope size={16} />Voir la consultation</Link>
            : can(u.role, "medical") && <Link href={`/consultations/nouvelle?patientId=${a.patientId}&appointmentId=${a.id}`} className="btn-primary"><Stethoscope size={16} />Démarrer la consultation</Link>}
        </>}
      />
      <div className="card p-4 flex flex-wrap gap-2">
        <span className="text-sm text-slate-500 self-center mr-2">Changer le statut :</span>
        {Object.entries(APPT_STATUS).map(([k, v]) => (
          <form key={k} action={setAppointmentStatus.bind(null, a.id, k)}>
            <button className={cn("badge px-3 py-1.5 cursor-pointer border", a.status === k ? v.cls + " border-current" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50")}>{v.label}</button>
          </form>
        ))}
      </div>
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3">
          <AppointmentForm action={updateAppointment.bind(null, a.id)} isEdit patient={{ id: a.patient.id, firstName: a.patient.firstName, lastName: a.patient.lastName, fileNumber: a.patient.fileNumber, phone: a.patient.phone }} start={inputDateTime(a.start)} duration={duration}
            type={a.type} reason={a.reason} notes={a.notes} status={a.status} cancelHref="/agenda" />
        </div>
        <div className="lg:col-span-2 space-y-6">
          <Section title="Rappel patient">
            <div className="p-5 space-y-3">
              <p className="text-sm bg-slate-50 rounded-xl p-3 text-slate-700">{msg}</p>
              <div className="flex flex-wrap gap-2">
                {wa && <a href={wa} target="_blank" className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700"><MessageCircle size={14} />WhatsApp</a>}
                {a.patient.phone && <a href={`sms:${a.patient.phone}?body=${encodeURIComponent(msg)}`} className="btn-secondary btn-sm">SMS</a>}
                {a.patient.phone && <a href={`tel:${a.patient.phone}`} className="btn-secondary btn-sm"><Phone size={14} />Appeler</a>}
              </div>
              {a.reminderSent ? <p className="text-xs text-emerald-700 flex items-center gap-1"><CheckCircle2 size={13} />Rappel envoyé le {fmtDateTime(a.reminderSentAt)}</p> : (
                <form action={markReminderSent.bind(null, a.id)}><button className="btn-ghost btn-sm"><CheckCircle2 size={14} />Marquer le rappel comme envoyé</button></form>
              )}
            </div>
          </Section>
          <Section title="Patient">
            <div className="p-5 grid grid-cols-2 gap-3">
              <Info label="Téléphone" value={a.patient.phone} /><Info label="Couverture" value={a.patient.insurance} />
              {can(u.role, "medical") && <Info label="Allergies" value={a.patient.allergies} />}
            </div>
          </Section>
          <form action={deleteAppointment.bind(null, a.id)} className="flex justify-end">
            <ConfirmButton message="Supprimer ce rendez-vous ?"><Trash2 size={14} />Supprimer le RDV</ConfirmButton>
          </form>
        </div>
      </div>
    </div>
  );
}
