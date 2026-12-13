import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, FileText, Trash2, FileBadge, Receipt } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, Info, Section, Badge } from "@/components/ui";
import ConfirmButton from "@/components/ConfirmButton";
import { fmtDateTime, fmtMoney, fullName, inputDateTime, INVOICE_STATUS } from "@/lib/utils";
import ConsultationForm from "../ConsultationForm";
import { updateConsultation, deleteConsultation } from "../actions";

export default async function ConsultationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  const u = await requireUser("medical");
  const { id } = await params;
  const edit = (await searchParams).edit === "1";
  const s = await getSettings();
  const c = await db.consultation.findUnique({
    where: { id },
    include: { patient: true, prescriptions: { include: { items: true } }, invoice: true, createdBy: { select: { name: true } } },
  });
  if (!c) notFound();
  const rx = c.prescriptions[0];

  if (edit) {
    const meds = await db.prescriptionItem.findMany({ distinct: ["medication"], select: { medication: true }, take: 500 });
    return (
      <div className="max-w-6xl">
        <PageHeader title="Modifier la consultation" subtitle={fullName(c.patient)} />
        <ConsultationForm
          action={updateConsultation.bind(null, id)} isEdit patient={c.patient} fee={c.fee} currency={s.currency} medList={meds.map((m) => m.medication)}
          initial={{ ...c, date: inputDateTime(c.date), nextVisit: inputDateTime(c.nextVisit) }} items={rx?.items} rxNotes={rx?.notes} cancelHref={`/consultations/${id}`}
        />
      </div>
    );
  }

  const bmi = c.weight && c.height ? (c.weight / (c.height / 100) ** 2).toFixed(1) : null;
  return (
    <div className="space-y-6">
      <PageHeader
        title={c.reason || "Consultation"}
        subtitle={<><Link href={`/patients/${c.patientId}`} className="text-brand-700 font-medium hover:underline">{fullName(c.patient)}</Link> · {fmtDateTime(c.date)}{c.createdBy ? ` · ${c.createdBy.name}` : ""}</>}
        actions={<>
          {rx && <Link href={`/impression/ordonnance/${rx.id}`} target="_blank" className="btn-primary"><FileText size={16} />Ordonnance</Link>}
          <Link href={`/impression/certificat/${c.id}`} target="_blank" className="btn-secondary"><FileBadge size={16} />Certificat</Link>
          {!c.invoice && <Link href={`/facturation/nouvelle?patientId=${c.patientId}&consultationId=${c.id}`} className="btn-secondary"><Receipt size={16} />Facturer</Link>}
          <Link href={`/consultations/${id}?edit=1`} className="btn-secondary"><Pencil size={16} />Modifier</Link>
        </>}
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[["Poids", c.weight && `${c.weight} kg`], ["Taille", c.height && `${c.height} cm`], ["IMC", bmi], ["T°", c.temperature && `${c.temperature} °C`],
          ["TA", c.bpSystolic && `${c.bpSystolic}/${c.bpDiastolic}`], ["Pouls", c.pulse && `${c.pulse} bpm`], ["Glycémie", c.glycemia && `${c.glycemia} g/L`]].map(([l, v]) => (
          <div key={l as string} className="card p-3"><p className="text-xs text-slate-500">{l}</p><p className="font-semibold mt-0.5">{v || "—"}</p></div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <Section title="Observation">
          <div className="p-5 grid gap-4">
            <Info label="Symptômes / anamnèse" value={c.symptoms} /><Info label="Examen clinique" value={c.examination} />
            <Info label="Diagnostic" value={c.diagnosis} /><Info label="Conduite à tenir" value={c.treatment} />
            <Info label="Notes privées" value={c.notes} /><Info label="Prochain contrôle" value={c.nextVisit ? fmtDateTime(c.nextVisit) : null} />
          </div>
        </Section>
        <div className="space-y-6">
          <Section title="Ordonnance">
            {!rx ? <p className="p-5 text-sm text-slate-500">Pas d&apos;ordonnance</p> : (
              <ul className="divide-y divide-slate-100">{rx.items.map((it) => (
                <li key={it.id} className="px-5 py-3 text-sm"><b>{it.medication}</b><p className="text-slate-500">{[it.dosage, it.frequency, it.duration, it.instructions].filter(Boolean).join(" · ")}</p></li>
              ))}</ul>
            )}
          </Section>
          <Section title="Facturation">
            <div className="p-5 flex items-center justify-between text-sm">
              <span>Honoraires : <b>{fmtMoney(c.fee, s.currency)}</b></span>
              {c.invoice ? <Link href={`/facturation/${c.invoice.id}`} className="flex items-center gap-2 hover:text-brand-700">{c.invoice.number} <Badge cls={INVOICE_STATUS[c.invoice.status]?.cls}>{INVOICE_STATUS[c.invoice.status]?.label}</Badge></Link> : <span className="text-slate-500">Non facturée</span>}
            </div>
          </Section>
        </div>
      </div>
      {can(u.role, "admin") && (
        <form action={deleteConsultation.bind(null, id)} className="flex justify-end">
          <ConfirmButton message="Supprimer cette consultation et son ordonnance ?"><Trash2 size={14} />Supprimer</ConfirmButton>
        </form>
      )}
    </div>
  );
}
