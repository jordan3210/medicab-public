import { notFound } from "next/navigation";
import { db, getSettings } from "@/lib/db";
import { fmtDate, fmtMoney, fullName } from "@/lib/utils";
import { Sheet } from "../../Letterhead";

export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSettings();
  const inv = await db.invoice.findUnique({ where: { id }, include: { items: true, patient: true, payments: true } });
  if (!inv) notFound();
  const due = inv.total - inv.paid;
  return (
    <Sheet s={s}>
      <div className="flex justify-between mb-10">
        <div>
          <h1 className="text-2xl font-semibold text-brand-800">{inv.status === "PAYEE" ? "REÇU / FACTURE" : "FACTURE"}</h1>
          <p className="text-slate-600">N° {inv.number}</p><p className="text-slate-600">Date : {fmtDate(inv.date)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Patient(e)</p><p className="font-semibold">{fullName(inv.patient)}</p>
          <p className="text-slate-600">Dossier {inv.patient.fileNumber}</p>
          {inv.patient.insurance !== "Aucune" && <p className="text-slate-600">{inv.patient.insurance} {inv.patient.insuranceNumber ?? ""}</p>}
        </div>
      </div>
      <table className="w-full text-sm">
        <thead><tr className="border-b-2 border-slate-800 text-left"><th className="py-2">Désignation</th><th className="py-2 text-right">Qté</th><th className="py-2 text-right">P.U.</th><th className="py-2 text-right">Montant</th></tr></thead>
        <tbody>{inv.items.map((it) => (
          <tr key={it.id} className="border-b border-slate-200"><td className="py-2">{it.description}</td><td className="py-2 text-right">{it.quantity}</td><td className="py-2 text-right">{fmtMoney(it.unitPrice, s.currency)}</td><td className="py-2 text-right">{fmtMoney(it.quantity * it.unitPrice, s.currency)}</td></tr>
        ))}</tbody>
      </table>
      <div className="mt-6 ml-auto w-64 space-y-1 text-sm">
        <div className="flex justify-between font-semibold text-base"><span>Total</span><span>{fmtMoney(inv.total, s.currency)}</span></div>
        <div className="flex justify-between"><span>Réglé</span><span>{fmtMoney(inv.paid, s.currency)}</span></div>
        <div className="flex justify-between border-t pt-1"><span>Reste dû</span><span className="font-semibold">{fmtMoney(due, s.currency)}</span></div>
      </div>
      {inv.payments.length > 0 && <p className="mt-6 text-xs text-slate-500">Règlements : {inv.payments.map((p) => `${fmtDate(p.date)} ${p.method} ${fmtMoney(p.amount, s.currency)}`).join(" · ")}</p>}
      <div className="mt-16 text-right"><p className="text-slate-500 text-xs">Signature et cachet</p><div className="h-20" /></div>
    </Sheet>
  );
}
