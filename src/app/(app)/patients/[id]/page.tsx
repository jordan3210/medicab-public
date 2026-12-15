import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Stethoscope, CalendarPlus, Archive, Trash2, AlertTriangle, Phone, FileText, Receipt, MessageCircle } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { Badge, Info, Section, Empty } from "@/components/ui";
import ConfirmButton from "@/components/ConfirmButton";
import { age, fmtDate, fmtDateTime, fmtMoney, fullName, APPT_STATUS, INVOICE_STATUS, waLink, cn } from "@/lib/utils";
import { toggleArchivePatient, deletePatient } from "../actions";

const TABS = [
  ["resume", "Résumé"], ["consultations", "Consultations"], ["ordonnances", "Ordonnances"],
  ["rdv", "Rendez-vous"], ["factures", "Factures"], ["historique", "Historique"],
] as const;

export default async function PatientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const tab = (await searchParams).tab ?? "resume";
  const medical = can(user.role, "medical");
  const s = await getSettings();
  const p = await db.patient.findUnique({
    where: { id },
    include: {
      consultations: { orderBy: { date: "desc" }, include: { createdBy: { select: { name: true } } } },
      prescriptions: { orderBy: { date: "desc" }, include: { items: true } },
      appointments: { orderBy: { start: "desc" } },
      invoices: { orderBy: { date: "desc" } },
    },
  });
  if (!p) notFound();
  const logs = tab === "historique" ? await db.auditLog.findMany({ where: { entityId: id }, orderBy: { createdAt: "desc" }, take: 100 }) : [];
  const balance = p.invoices.filter((i) => i.status !== "ANNULEE").reduce((a, i) => a + i.total - i.paid, 0);
  const upcoming = p.appointments.filter((a) => a.start > new Date() && !["ANNULE"].includes(a.status)).reverse();
  const visible = TABS.filter(([k]) => medical || !["consultations", "ordonnances"].includes(k));
  const wa = waLink(p.phone, undefined, s.demoMode);

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className={cn("grid h-14 w-14 place-items-center rounded-2xl text-xl font-semibold", p.gender === "F" ? "bg-rose-50 text-rose-600" : "bg-sky-50 text-sky-600")}>
            {p.firstName[0]}{p.lastName[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold">{fullName(p)}</h1>
              <Badge cls="bg-slate-100 text-slate-600 font-mono">{p.fileNumber}</Badge>
              {p.archived && <Badge cls="bg-zinc-200 text-zinc-700">Archivé</Badge>}
              {balance > 0 && <Badge cls="bg-rose-100 text-rose-700">Solde dû : {fmtMoney(balance, s.currency)}</Badge>}
            </div>
            <p className="text-sm text-slate-500 mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <span>{p.gender === "F" ? "Femme" : "Homme"}{p.birthDate ? ` · ${age(p.birthDate)} ans (${fmtDate(p.birthDate)})` : ""}</span>
              {p.phone && <a href={`tel:${p.phone}`} className="inline-flex items-center gap-1 hover:text-brand-700"><Phone size={13} />{p.phone}</a>}
              {wa && <a href={wa} target="_blank" className="inline-flex items-center gap-1 hover:text-emerald-700"><MessageCircle size={13} />WhatsApp</a>}
              <span>{p.insurance}{p.insuranceNumber ? ` · ${p.insuranceNumber}` : ""}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {medical && <Link href={`/consultations/nouvelle?patientId=${p.id}`} className="btn-primary"><Stethoscope size={16} />Consultation</Link>}
            <Link href={`/agenda/nouveau?patientId=${p.id}`} className="btn-secondary"><CalendarPlus size={16} />RDV</Link>
            <Link href={`/facturation/nouvelle?patientId=${p.id}`} className="btn-secondary"><Receipt size={16} />Facture</Link>
            <Link href={`/patients/${p.id}/modifier`} className="btn-secondary"><Pencil size={16} />Modifier</Link>
          </div>
        </div>
        {medical && (p.allergies || p.chronicDiseases) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {p.allergies && <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-800"><AlertTriangle size={15} /><b>Allergies :</b> {p.allergies}</div>}
            {p.chronicDiseases && <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900"><b>Chronique :</b> {p.chronicDiseases}</div>}
          </div>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {visible.map(([k, label]) => (
          <Link key={k} href={`/patients/${p.id}?tab=${k}`} className={cn("px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px", tab === k ? "border-brand-600 text-brand-700 font-medium" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {label}
          </Link>
        ))}
      </div>

      {tab === "resume" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <Section title="Informations" className="lg:col-span-1">
            <div className="p-5 grid grid-cols-2 gap-4">
              <Info label="CIN" value={p.cin} /><Info label="Profession" value={p.profession} />
              <Info label="Email" value={p.email} /><Info label="Ville" value={p.city} />
              <Info label="Adresse" value={p.address} /><Info label="Groupe sanguin" value={p.bloodGroup} />
              <Info label="Créé le" value={fmtDate(p.createdAt)} /><Info label="Notes" value={p.notes} />
            </div>
          </Section>
          {medical ? (
            <Section title="Antécédents" className="lg:col-span-2">
              <div className="p-5 grid sm:grid-cols-2 gap-4">
                <Info label="Médicaux" value={p.medicalHistory} /><Info label="Chirurgicaux" value={p.surgicalHistory} />
                <Info label="Familiaux" value={p.familyHistory} /><Info label="Traitement en cours" value={p.currentTreatment} />
              </div>
            </Section>
          ) : <div className="lg:col-span-2" />}
          <Section title="Prochains rendez-vous" className="lg:col-span-1">
            {upcoming.length === 0 ? <p className="p-5 text-sm text-slate-500">Aucun rendez-vous à venir</p> : (
              <ul className="divide-y divide-slate-100">{upcoming.map((a) => (
                <li key={a.id} className="px-5 py-3 text-sm flex justify-between"><span>{fmtDateTime(a.start)} · {a.type}</span><Badge cls={APPT_STATUS[a.status]?.cls}>{APPT_STATUS[a.status]?.label}</Badge></li>
              ))}</ul>
            )}
          </Section>
          {medical && (
            <Section title="Évolution des constantes" className="lg:col-span-2">
              {p.consultations.length === 0 ? <p className="p-5 text-sm text-slate-500">Pas encore de consultation</p> : (
                <div className="overflow-x-auto"><table className="table">
                  <thead><tr><th>Date</th><th>Poids</th><th>IMC</th><th>TA</th><th>Pouls</th><th>T°</th><th>Glycémie</th></tr></thead>
                  <tbody>{p.consultations.slice(0, 8).map((c) => (
                    <tr key={c.id}>
                      <td>{fmtDate(c.date)}</td><td>{c.weight ? `${c.weight} kg` : "—"}</td>
                      <td>{c.weight && c.height ? (c.weight / (c.height / 100) ** 2).toFixed(1) : "—"}</td>
                      <td>{c.bpSystolic ? `${c.bpSystolic}/${c.bpDiastolic}` : "—"}</td>
                      <td>{c.pulse ?? "—"}</td><td>{c.temperature ? `${c.temperature}°` : "—"}</td><td>{c.glycemia ?? "—"}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </Section>
          )}
        </div>
      )}

      {tab === "consultations" && medical && (
        <div className="card overflow-hidden">
          {p.consultations.length === 0 ? <Empty icon={Stethoscope} title="Aucune consultation" /> : (
            <ul className="divide-y divide-slate-100">{p.consultations.map((c) => (
              <li key={c.id}>
                <Link href={`/consultations/${c.id}`} className="flex gap-4 px-5 py-4 hover:bg-brand-50/40">
                  <div className="w-24 text-sm text-slate-500">{fmtDate(c.date)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{c.reason || "Consultation"}</p>
                    <p className="text-sm text-slate-500 truncate">{c.diagnosis ? `Diagnostic : ${c.diagnosis}` : ""}</p>
                  </div>
                  <div className="text-sm text-slate-500">{fmtMoney(c.fee, s.currency)}</div>
                </Link>
              </li>
            ))}</ul>
          )}
        </div>
      )}

      {tab === "ordonnances" && medical && (
        <div className="grid md:grid-cols-2 gap-4">
          {p.prescriptions.length === 0 ? <div className="card md:col-span-2"><Empty icon={FileText} title="Aucune ordonnance" /></div> :
            p.prescriptions.map((o) => (
              <div key={o.id} className="card p-5">
                <div className="flex justify-between items-center mb-3">
                  <p className="font-medium">{fmtDate(o.date)}</p>
                  <Link href={`/impression/ordonnance/${o.id}`} target="_blank" className="btn-secondary btn-sm"><FileText size={14} />Imprimer</Link>
                </div>
                <ul className="space-y-1.5 text-sm">{o.items.map((it) => (
                  <li key={it.id}><b>{it.medication}</b> <span className="text-slate-500">— {[it.dosage, it.frequency, it.duration].filter(Boolean).join(", ")}</span></li>
                ))}</ul>
              </div>
            ))}
        </div>
      )}

      {tab === "rdv" && (
        <div className="card overflow-hidden">
          {p.appointments.length === 0 ? <Empty icon={CalendarPlus} title="Aucun rendez-vous" /> : (
            <table className="table"><thead><tr><th>Date</th><th>Type</th><th>Motif</th><th>Statut</th></tr></thead>
              <tbody>{p.appointments.map((a) => (
                <tr key={a.id}><td>{fmtDateTime(a.start)}</td><td>{a.type}</td><td>{a.reason ?? "—"}</td><td><Badge cls={APPT_STATUS[a.status]?.cls}>{APPT_STATUS[a.status]?.label}</Badge></td></tr>
              ))}</tbody></table>
          )}
        </div>
      )}

      {tab === "factures" && (
        <div className="card overflow-hidden">
          {p.invoices.length === 0 ? <Empty icon={Receipt} title="Aucune facture" /> : (
            <table className="table"><thead><tr><th>N°</th><th>Date</th><th>Total</th><th>Payé</th><th>Statut</th></tr></thead>
              <tbody>{p.invoices.map((i) => (
                <tr key={i.id}><td><Link className="font-medium hover:text-brand-700" href={`/facturation/${i.id}`}>{i.number}</Link></td><td>{fmtDate(i.date)}</td><td>{fmtMoney(i.total, s.currency)}</td><td>{fmtMoney(i.paid, s.currency)}</td><td><Badge cls={INVOICE_STATUS[i.status]?.cls}>{INVOICE_STATUS[i.status]?.label}</Badge></td></tr>
              ))}</tbody></table>
          )}
        </div>
      )}

      {tab === "historique" && (
        <div className="card overflow-hidden">
          {logs.length === 0 ? <Empty icon={FileText} title="Aucune action enregistrée" /> : (
            <table className="table"><thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Détails</th></tr></thead>
              <tbody>{logs.map((l) => (
                <tr key={l.id}><td className="whitespace-nowrap">{fmtDateTime(l.createdAt)}</td><td>{l.userName}</td><td><Badge>{l.action}</Badge></td><td className="text-slate-500 text-xs">{l.details}</td></tr>
              ))}</tbody></table>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <form action={toggleArchivePatient.bind(null, p.id)}>
          <button className="btn-ghost btn-sm"><Archive size={14} />{p.archived ? "Désarchiver" : "Archiver"}</button>
        </form>
        {can(user.role, "admin") && (
          <form action={deletePatient.bind(null, p.id)}>
            <ConfirmButton message="Supprimer définitivement ce patient et tout son dossier (consultations, factures…) ? Cette action est irréversible.">
              <Trash2 size={14} />Supprimer
            </ConfirmButton>
          </form>
        )}
      </div>
    </div>
  );
}
