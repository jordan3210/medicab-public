import Link from "next/link";
import { Receipt, Plus, Download } from "lucide-react";
import { startOfMonth } from "date-fns";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Badge, Empty, Pagination, StatCard } from "@/components/ui";
import { fmtDate, fmtMoney, fullName, inputDate, INVOICE_STATUS } from "@/lib/utils";
import type { Prisma } from "@prisma/client";
import { Wallet, AlertTriangle, TrendingUp } from "lucide-react";

const PER = 30;
export default async function Facturation({ searchParams }: { searchParams: Promise<{ q?: string; statut?: string; from?: string; to?: string; page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const s = await getSettings();
  const unpaidOnly = sp.statut === "IMPAYEE";
  const from = sp.from ? new Date(sp.from) : unpaidOnly ? new Date(2000, 0, 1) : startOfMonth(new Date());
  const to = sp.to ? new Date(sp.to + "T23:59:59") : new Date(new Date().setHours(23, 59, 59));
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.InvoiceWhereInput = { date: { gte: from, lte: to } };
  if (sp.statut) where.status = unpaidOnly ? { in: ["IMPAYEE", "PARTIELLE"] } : sp.statut;
  if (sp.q) where.OR = [{ number: { contains: sp.q } }, { patient: { lastName: { contains: sp.q } } }, { patient: { firstName: { contains: sp.q } } }];
  const [total, rows, agg, payments] = await Promise.all([
    db.invoice.count({ where }),
    db.invoice.findMany({ where, include: { patient: true }, orderBy: { date: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.invoice.aggregate({ where: { ...where, status: where.status ?? { not: "ANNULEE" } }, _sum: { total: true, paid: true } }),
    db.payment.groupBy({ by: ["method"], where: { date: { gte: from, lte: to } }, _sum: { amount: true } }),
  ]);
  const billed = agg._sum.total ?? 0, paid = agg._sum.paid ?? 0;
  const base = `/facturation?q=${sp.q ?? ""}&statut=${sp.statut ?? ""}&from=${inputDate(from)}&to=${inputDate(to)}`;
  return (
    <div>
      <PageHeader title="Facturation" subtitle={`Du ${fmtDate(from)} au ${fmtDate(to)}`}
        actions={<>
          <a href={`/api/export/factures?format=xlsx&from=${inputDate(from)}&to=${inputDate(to)}`} className="btn-secondary"><Download size={16} />Excel</a>
          <Link href="/facturation/nouvelle" className="btn-primary"><Plus size={16} />Nouvelle facture</Link>
        </>} />
      <div className="grid sm:grid-cols-3 gap-4 mb-4">
        <StatCard label="Facturé" value={fmtMoney(billed, s.currency)} icon={TrendingUp} />
        <StatCard label="Encaissé" value={fmtMoney(paid, s.currency)} icon={Wallet} tone="violet" hint={payments.map((p) => `${p.method} ${Math.round(p._sum.amount ?? 0)}`).join(" · ") || undefined} />
        <StatCard label="Reste à encaisser" value={fmtMoney(billed - paid, s.currency)} icon={AlertTriangle} tone="rose" />
      </div>
      <form className="card p-3 mb-4 flex flex-col sm:flex-row gap-2">
        <input name="q" defaultValue={sp.q} placeholder="N° facture, patient…" className="input flex-1" />
        <select name="statut" defaultValue={sp.statut ?? ""} className="input sm:w-44">
          <option value="">Tous statuts</option><option value="IMPAYEE">Impayées + partielles</option><option value="PAYEE">Payées</option><option value="ANNULEE">Annulées</option>
        </select>
        <input type="date" name="from" defaultValue={inputDate(from)} className="input sm:w-40" />
        <input type="date" name="to" defaultValue={inputDate(to)} className="input sm:w-40" />
        <button className="btn-primary">Filtrer</button>
      </form>
      <div className="card overflow-hidden">
        {rows.length === 0 ? <Empty icon={Receipt} title="Aucune facture" /> : (
          <div className="overflow-x-auto"><table className="table">
            <thead><tr><th>N°</th><th>Date</th><th>Patient</th><th className="text-right">Total</th><th className="text-right">Réglé</th><th>Statut</th></tr></thead>
            <tbody>{rows.map((i) => (
              <tr key={i.id}>
                <td><Link href={`/facturation/${i.id}`} className="font-medium font-mono text-xs hover:text-brand-700">{i.number}</Link></td>
                <td className="text-slate-500">{fmtDate(i.date)}</td>
                <td><Link href={`/patients/${i.patientId}`} className="hover:text-brand-700">{fullName(i.patient)}</Link></td>
                <td className="text-right">{fmtMoney(i.total, s.currency)}</td><td className="text-right">{fmtMoney(i.paid, s.currency)}</td>
                <td><Badge cls={INVOICE_STATUS[i.status]?.cls}>{INVOICE_STATUS[i.status]?.label}</Badge></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} base={base} />
      </div>
    </div>
  );
}
