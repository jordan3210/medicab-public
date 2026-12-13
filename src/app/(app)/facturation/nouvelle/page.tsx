import Link from "next/link";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import PatientPicker from "@/components/PatientPicker";
import SubmitButton from "@/components/SubmitButton";
import { inputDate, PAYMENT_METHODS } from "@/lib/utils";
import InvoiceItems from "../InvoiceItems";
import { createInvoice } from "../actions";

export default async function NewInvoice({ searchParams }: { searchParams: Promise<{ patientId?: string; consultationId?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const s = await getSettings();
  const patient = sp.patientId ? await db.patient.findUnique({ where: { id: sp.patientId }, select: { id: true, firstName: true, lastName: true, fileNumber: true, phone: true } }) : null;
  const c = sp.consultationId ? await db.consultation.findUnique({ where: { id: sp.consultationId } }) : null;
  const presets = [
    { label: "Consultation", price: s.consultationFee }, { label: "Contrôle", price: Math.round(s.consultationFee * 0.6) },
    { label: "ECG", price: 200 }, { label: "Injection", price: 50 }, { label: "Pansement", price: 80 }, { label: "Certificat", price: 100 },
  ];
  return (
    <div className="max-w-4xl">
      <PageHeader title="Nouvelle facture" />
      <form action={createInvoice} className="space-y-6">
        {c && <input type="hidden" name="consultationId" value={c.id} />}
        <div className="card p-5 grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2"><label className="label">Patient *</label><PatientPicker initial={patient} /></div>
          <div><label className="label">Date</label><input type="date" name="date" defaultValue={inputDate(new Date())} className="input" /></div>
        </div>
        <div className="card p-5">
          <div className="grid grid-cols-12 gap-2 text-xs text-slate-500 mb-1"><span className="col-span-6">Désignation</span><span className="col-span-2">Qté</span><span className="col-span-3">Prix unitaire ({s.currency})</span></div>
          <InvoiceItems currency={s.currency} presets={presets} initial={[{ description: c?.reason ? `Consultation — ${c.reason}` : "Consultation", quantity: 1, unitPrice: c?.fee ?? s.consultationFee }]} />
        </div>
        <div className="card p-5 grid sm:grid-cols-3 gap-4">
          <div><label className="label">Montant réglé maintenant</label><input name="paid" inputMode="decimal" defaultValue={0} className="input" /></div>
          <div><label className="label">Mode de paiement</label><select name="method" className="input">{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
          <div><label className="label">Notes</label><input name="notes" className="input" /></div>
        </div>
        <div className="flex justify-end gap-2"><Link href="/facturation" className="btn-secondary">Annuler</Link><SubmitButton>Créer la facture</SubmitButton></div>
      </form>
    </div>
  );
}
