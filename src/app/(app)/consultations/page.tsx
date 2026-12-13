import Link from "next/link";
import { Stethoscope, Plus } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Empty, Pagination } from "@/components/ui";
import { fmtDateTime, fmtMoney, fullName, inputDate } from "@/lib/utils";
import type { Prisma } from "@prisma/client";
import { startOfMonth } from "date-fns";

const PER = 30;
export default async function Consultations({ searchParams }: { searchParams: Promise<{ q?: string; from?: string; to?: string; page?: string }> }) {
  await requireUser("medical");
  const sp = await searchParams;
  const s = await getSettings();
  const from = sp.from ? new Date(sp.from) : startOfMonth(new Date());
  const to = sp.to ? new Date(sp.to + "T23:59:59") : new Date(new Date().setHours(23, 59, 59));
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.ConsultationWhereInput = { date: { gte: from, lte: to } };
  if (sp.q) where.OR = [{ reason: { contains: sp.q } }, { diagnosis: { contains: sp.q } }, { patient: { lastName: { contains: sp.q } } }, { patient: { firstName: { contains: sp.q } } }];
  const [total, rows, agg] = await Promise.all([
    db.consultation.count({ where }),
    db.consultation.findMany({ where, include: { patient: true }, orderBy: { date: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.consultation.aggregate({ where, _sum: { fee: true } }),
  ]);
  return (
    <div>
      <PageHeader title="Consultations" subtitle={`${total} consultation(s) · ${fmtMoney(agg._sum.fee ?? 0, s.currency)} d'honoraires`}
        actions={<Link href="/consultations/nouvelle" className="btn-primary"><Plus size={16} />Nouvelle consultation</Link>} />
      <form className="card p-3 mb-4 flex flex-col sm:flex-row gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Patient, motif, diagnostic…" className="input flex-1" />
        <input type="date" name="from" defaultValue={inputDate(from)} className="input sm:w-44" />
        <input type="date" name="to" defaultValue={inputDate(to)} className="input sm:w-44" />
        <button className="btn-primary">Filtrer</button>
      </form>
      <div className="card overflow-hidden">
        {rows.length === 0 ? <Empty icon={Stethoscope} title="Aucune consultation sur la période" /> : (
          <div className="overflow-x-auto"><table className="table">
            <thead><tr><th>Date</th><th>Patient</th><th>Motif</th><th className="hidden md:table-cell">Diagnostic</th><th className="text-right">Honoraires</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.id}>
                <td className="whitespace-nowrap text-slate-500">{fmtDateTime(c.date)}</td>
                <td><Link href={`/consultations/${c.id}`} className="font-medium hover:text-brand-700">{fullName(c.patient)}</Link></td>
                <td>{c.reason ?? "—"}</td><td className="hidden md:table-cell text-slate-500">{c.diagnosis ?? "—"}</td>
                <td className="text-right">{fmtMoney(c.fee, s.currency)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} base={`/consultations?q=${sp.q ?? ""}&from=${inputDate(from)}&to=${inputDate(to)}`} />
      </div>
    </div>
  );
}
