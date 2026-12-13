import Link from "next/link";
import { Users, Plus, Search, Download } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Badge, Empty, Pagination } from "@/components/ui";
import { age, fmtDate, INSURANCES } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

const PER = 25;

export default async function Patients({ searchParams }: { searchParams: Promise<{ q?: string; ins?: string; arch?: string; page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.PatientWhereInput = { archived: sp.arch === "1" };
  if (sp.ins) where.insurance = sp.ins;
  if (q) {
    const words = q.split(/\s+/);
    where.AND = words.map((w) => ({
      OR: [{ firstName: { contains: w } }, { lastName: { contains: w } }, { phone: { contains: w } }, { fileNumber: { contains: w } }, { cin: { contains: w } }],
    }));
  }
  const [total, patients] = await Promise.all([
    db.patient.count({ where }),
    db.patient.findMany({
      where, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], skip: (page - 1) * PER, take: PER,
      include: { consultations: { orderBy: { date: "desc" }, take: 1, select: { date: true } } },
    }),
  ]);
  const base = `/patients?q=${encodeURIComponent(q)}&ins=${sp.ins ?? ""}&arch=${sp.arch ?? ""}`;

  return (
    <div>
      <PageHeader
        title="Patients"
        subtitle={`${total} dossier${total > 1 ? "s" : ""}${sp.arch === "1" ? " archivé(s)" : ""}`}
        actions={<>
          <a href="/api/export/patients?format=xlsx" className="btn-secondary"><Download size={16} />Excel</a>
          <Link href="/patients/nouveau" className="btn-primary"><Plus size={16} />Nouveau patient</Link>
        </>}
      />
      <form className="card p-3 mb-4 flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder="Nom, prénom, téléphone, n° dossier, CIN…" className="input pl-9" autoFocus />
        </div>
        <select name="ins" defaultValue={sp.ins ?? ""} className="input sm:w-44">
          <option value="">Toutes couvertures</option>{INSURANCES.map((i) => <option key={i}>{i}</option>)}
        </select>
        <select name="arch" defaultValue={sp.arch ?? ""} className="input sm:w-36"><option value="">Actifs</option><option value="1">Archivés</option></select>
        <button className="btn-primary">Rechercher</button>
      </form>
      <div className="card overflow-hidden">
        {patients.length === 0 ? <Empty icon={Users} title="Aucun patient trouvé">Modifiez la recherche ou créez un nouveau dossier.</Empty> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Dossier</th><th>Patient</th><th className="hidden md:table-cell">Âge</th><th>Téléphone</th><th className="hidden md:table-cell">Couverture</th><th className="hidden lg:table-cell">Dernière visite</th></tr></thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td className="text-slate-500 font-mono text-xs">{p.fileNumber}</td>
                    <td>
                      <Link href={`/patients/${p.id}`} className="font-medium hover:text-brand-700">{p.lastName.toUpperCase()} {p.firstName}</Link>
                      {p.allergies && <Badge cls="ml-2 bg-rose-100 text-rose-700">Allergie</Badge>}
                    </td>
                    <td className="hidden md:table-cell">{age(p.birthDate) ?? "—"} {p.birthDate ? "ans" : ""}</td>
                    <td>{p.phone ? <a href={`tel:${p.phone}`} className="hover:text-brand-700">{p.phone}</a> : "—"}</td>
                    <td className="hidden md:table-cell"><Badge>{p.insurance}</Badge></td>
                    <td className="hidden lg:table-cell text-slate-500">{fmtDate(p.consultations[0]?.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} base={base} />
      </div>
    </div>
  );
}
