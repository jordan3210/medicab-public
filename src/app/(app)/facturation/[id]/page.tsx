import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Ban, Trash2, User } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, Section, Badge } from "@/components/ui";
import ConfirmButton from "@/components/ConfirmButton";
import { fmtDate, fmtMoney, fullName, INVOICE_STATUS, PAYMENT_METHODS } from "@/lib/utils";
import { addPayment, cancelInvoice, deleteInvoice } from "../actions";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const s = await getSettings();
  const inv = await db.invoice.findUnique({ where: { id }, include: { patient: true, items: true, payments: { orderBy: { date: "asc" } } } });
  if (!inv) notFound();
  const due = inv.total - inv.paid;
  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title={`Facture ${inv.number}`}
        subtitle={<span className="flex items-center gap-2">{fmtDate(inv.date)} · <Link href={`/patients/${inv.patientId}`} className="text-brand-700 hover:underline">{fullName(inv.patient)}</Link> <Badge cls={INVOICE_STATUS[inv.status]?.cls}>{INVOICE_STATUS[inv.status]?.label}</Badge></span>}
        actions={<>
          <Link href={`/patients/${inv.patientId}?tab=factures`} className="btn-secondary"><User size={16} />Patient</Link>
          <Link href={`/impression/facture/${inv.id}`} target="_blank" className="btn-primary"><Printer size={16} />Imprimer</Link>
        </>}
      />
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card p-4"><p className="text-xs text-slate-500">Total</p><p className="text-xl font-semibold">{fmtMoney(inv.total, s.currency)}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Réglé</p><p className="text-xl font-semibold text-emerald-700">{fmtMoney(inv.paid, s.currency)}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Reste dû</p><p className="text-xl font-semibold text-rose-700">{fmtMoney(due, s.currency)}</p></div>
      </div>
      <Section title="Détail">
        <table className="table"><thead><tr><th>Désignation</th><th className="text-right">Qté</th><th className="text-right">P.U.</th><th className="text-right">Montant</th></tr></thead>
          <tbody>{inv.items.map((it) => <tr key={it.id}><td>{it.description}</td><td className="text-right">{it.quantity}</td><td className="text-right">{fmtMoney(it.unitPrice, s.currency)}</td><td className="text-right">{fmtMoney(it.quantity * it.unitPrice, s.currency)}</td></tr>)}</tbody>
        </table>
      </Section>
      <Section title="Règlements">
        {inv.payments.length > 0 && (
          <table className="table"><thead><tr><th>Date</th><th>Mode</th><th>Référence</th><th className="text-right">Montant</th></tr></thead>
            <tbody>{inv.payments.map((p) => <tr key={p.id}><td>{fmtDate(p.date, "dd/MM/yyyy HH:mm")}</td><td>{p.method}</td><td>{p.reference ?? "—"}</td><td className="text-right">{fmtMoney(p.amount, s.currency)}</td></tr>)}</tbody>
          </table>
        )}
        {due > 0 && inv.status !== "ANNULEE" && (
          <form action={addPayment.bind(null, inv.id)} className="p-5 grid sm:grid-cols-4 gap-3 items-end border-t border-slate-100">
            <div><label className="label">Montant</label><input name="amount" inputMode="decimal" defaultValue={due} className="input" /></div>
            <div><label className="label">Mode</label><select name="method" className="input">{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
            <div><label className="label">Référence (chèque…)</label><input name="reference" className="input" /></div>
            <button className="btn-primary">Encaisser</button>
          </form>
        )}
      </Section>
      {inv.notes && <p className="text-sm text-slate-600">Notes : {inv.notes}</p>}
      <div className="flex justify-end gap-2">
        {inv.status !== "ANNULEE" && <form action={cancelInvoice.bind(null, inv.id)}><ConfirmButton className="btn-ghost btn-sm" message="Annuler cette facture ?"><Ban size={14} />Annuler la facture</ConfirmButton></form>}
        {can(u.role, "admin") && <form action={deleteInvoice.bind(null, inv.id)}><ConfirmButton message="Supprimer définitivement cette facture ?"><Trash2 size={14} />Supprimer</ConfirmButton></form>}
      </div>
    </div>
  );
}
