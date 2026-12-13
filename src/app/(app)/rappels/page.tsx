import Link from "next/link";
import { MessageCircle, CheckCircle2, Bell, Trash2, Plus, Undo2 } from "lucide-react";
import { addHours, endOfDay, format } from "date-fns";
import { fr } from "date-fns/locale";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Section, Badge, Empty } from "@/components/ui";
import PatientPicker from "@/components/PatientPicker";
import { fmtDate, fullName, inputDateTime, waPhone, REMINDER_STATUS, cn } from "@/lib/utils";
import { reminderMessage } from "@/lib/reminders";
import { markReminderSent } from "../agenda/actions";
import { createReminder, setReminderStatus, deleteReminder } from "./actions";

const CHANNELS: Record<string, string> = { INTERNE: "Tâche interne", APPEL: "Appel", WHATSAPP: "WhatsApp", SMS: "SMS", EMAIL: "Email" };

export default async function Rappels({ searchParams }: { searchParams: Promise<{ voir?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const s = await getSettings();
  const now = new Date();
  const horizon = addHours(now, Math.max(s.reminderHoursBefore, 24) + 24);
  const [toRemind, reminders] = await Promise.all([
    db.appointment.findMany({ where: { start: { gte: now, lte: horizon }, status: { in: ["PLANIFIE", "CONFIRME"] }, reminderSent: false }, include: { patient: true }, orderBy: { start: "asc" } }),
    db.reminder.findMany({ where: sp.voir === "tous" ? {} : { status: "A_FAIRE" }, include: { patient: true }, orderBy: { dueDate: "asc" }, take: 200 }),
  ]);
  const eod = endOfDay(now);

  return (
    <div className="space-y-6">
      <PageHeader title="Rappels" subtitle="Rappels de rendez-vous aux patients et tâches du cabinet" />

      <Section title={`Rendez-vous à rappeler (${toRemind.length})`} actions={<span className="text-xs text-slate-500">Prochaines {Math.round((horizon.getTime() - now.getTime()) / 3600000)} h</span>}>
        {toRemind.length === 0 ? <Empty icon={CheckCircle2} title="Tous les patients ont été prévenus" /> : (
          <ul className="divide-y divide-slate-100">
            {toRemind.map((a) => {
              const wa = waPhone(a.patient.phone);
              const msg = reminderMessage(s, a);
              return (
                <li key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3">
                  <div className="w-40 text-sm"><p className="font-semibold text-brand-700">{format(a.start, "EEE d MMM · HH:mm", { locale: fr })}</p><p className="text-xs text-slate-500">{a.type}</p></div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/agenda/${a.id}`} className="font-medium hover:text-brand-700">{fullName(a.patient)}</Link>
                    <p className="text-xs text-slate-500 truncate">{a.patient.phone ?? "Pas de téléphone"}</p>
                  </div>
                  <div className="flex gap-2">
                    {wa ? <a href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" className="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700"><MessageCircle size={14} />WhatsApp</a> : <Badge cls="bg-rose-100 text-rose-700">Sans numéro</Badge>}
                    {a.patient.phone && <a href={`sms:${a.patient.phone}?body=${encodeURIComponent(msg)}`} className="btn-secondary btn-sm">SMS</a>}
                    <form action={markReminderSent.bind(null, a.id)}><button className="btn-secondary btn-sm"><CheckCircle2 size={14} />Envoyé</button></form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <div className="grid lg:grid-cols-3 gap-6">
        <Section title="Nouveau rappel / tâche">
          <form action={createReminder} className="p-5 space-y-3">
            <div><label className="label">Titre *</label><input name="title" required className="input" placeholder="Ex : rappeler pour résultats" /></div>
            <div><label className="label">Échéance</label><input type="datetime-local" name="dueDate" defaultValue={inputDateTime(now)} className="input" /></div>
            <div><label className="label">Canal</label><select name="channel" className="input">{Object.entries(CHANNELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div><label className="label">Patient (optionnel)</label><PatientPicker required={false} /></div>
            <div><label className="label">Détails</label><textarea name="message" rows={2} className="input" /></div>
            <button className="btn-primary w-full"><Plus size={16} />Ajouter</button>
          </form>
        </Section>
        <Section title="Tâches & rappels" className="lg:col-span-2" actions={
          <Link href={sp.voir === "tous" ? "/rappels" : "/rappels?voir=tous"} className="btn-ghost btn-sm">{sp.voir === "tous" ? "À faire seulement" : "Tout afficher"}</Link>
        }>
          {reminders.length === 0 ? <Empty icon={Bell} title="Aucune tâche en attente" /> : (
            <ul className="divide-y divide-slate-100">
              {reminders.map((r) => (
                <li key={r.id} className="flex items-start gap-3 px-5 py-3">
                  <Bell size={16} className={cn("mt-0.5 shrink-0", r.status === "A_FAIRE" && r.dueDate <= eod ? "text-rose-600" : "text-slate-400")} />
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm font-medium", r.status !== "A_FAIRE" && "line-through text-slate-400")}>{r.title}</p>
                    <p className="text-xs text-slate-500">
                      {fmtDate(r.dueDate, "dd/MM/yyyy HH:mm")} · {CHANNELS[r.channel]}
                      {r.patient && <> · <Link href={`/patients/${r.patient.id}`} className="hover:text-brand-700">{fullName(r.patient)}</Link></>}
                    </p>
                    {r.message && <p className="text-xs text-slate-600 mt-1">{r.message}</p>}
                  </div>
                  <Badge cls={REMINDER_STATUS[r.status]?.cls}>{REMINDER_STATUS[r.status]?.label}</Badge>
                  <div className="flex gap-1">
                    {r.status === "A_FAIRE" ? (
                      <form action={setReminderStatus.bind(null, r.id, "FAIT")}><button className="btn-ghost btn-sm p-1.5" title="Marquer fait"><CheckCircle2 size={15} /></button></form>
                    ) : (
                      <form action={setReminderStatus.bind(null, r.id, "A_FAIRE")}><button className="btn-ghost btn-sm p-1.5" title="Rouvrir"><Undo2 size={15} /></button></form>
                    )}
                    <form action={deleteReminder.bind(null, r.id)}><button className="btn-ghost btn-sm p-1.5 text-rose-600" title="Supprimer"><Trash2 size={15} /></button></form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
