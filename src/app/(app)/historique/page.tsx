import Link from "next/link";
import { History, Download } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, Badge, Empty, Pagination } from "@/components/ui";
import { fmtDateTime, inputDate } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

const ACTION_CLS: Record<string, string> = {
  CREATION: "bg-emerald-100 text-emerald-700", MODIFICATION: "bg-sky-100 text-sky-700", SUPPRESSION: "bg-rose-100 text-rose-700",
  CONNEXION: "bg-slate-100 text-slate-600", EXPORT: "bg-violet-100 text-violet-700", IMPORT: "bg-amber-100 text-amber-800",
  SAUVEGARDE: "bg-violet-100 text-violet-700", RESTAURATION: "bg-rose-100 text-rose-700",
};
const LINK: Record<string, string> = { Patient: "/patients/", Consultation: "/consultations/", Facture: "/facturation/", "Rendez-vous": "/agenda/", Produit: "/stock/", Stock: "/stock/" };
const PER = 50;

export default async function Historique({ searchParams }: { searchParams: Promise<{ entity?: string; action?: string; user?: string; from?: string; to?: string; page?: string }> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.AuditLogWhereInput = {};
  if (sp.entity) where.entity = sp.entity;
  if (sp.action) where.action = sp.action;
  if (sp.user) where.userName = sp.user;
  if (sp.from || sp.to) where.createdAt = { gte: sp.from ? new Date(sp.from) : undefined, lte: sp.to ? new Date(sp.to + "T23:59:59") : undefined };
  // Les secrétaires ne voient pas le détail des actes médicaux
  if (!can(u.role, "medical")) where.entity = sp.entity && sp.entity !== "Consultation" ? sp.entity : { not: "Consultation" };
  const [total, rows, entities, users] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.auditLog.findMany({ distinct: ["entity"], select: { entity: true } }),
    db.auditLog.findMany({ distinct: ["userName"], select: { userName: true } }),
  ]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== "page" && v) as [string, string][]).toString();
  return (
    <div>
      <PageHeader title="Historique" subtitle={`Journal complet des actions · ${total} entrées`}
        actions={can(u.role, "data") && <a href={`/api/export/historique?format=xlsx&${qs}`} className="btn-secondary"><Download size={16} />Excel</a>} />
      <form className="card p-3 mb-4 grid grid-cols-2 lg:grid-cols-6 gap-2">
        <select name="entity" defaultValue={sp.entity ?? ""} className="input"><option value="">Tous les modules</option>{entities.map((e) => <option key={e.entity}>{e.entity}</option>)}</select>
        <select name="action" defaultValue={sp.action ?? ""} className="input"><option value="">Toutes actions</option>{Object.keys(ACTION_CLS).map((a) => <option key={a}>{a}</option>)}</select>
        <select name="user" defaultValue={sp.user ?? ""} className="input"><option value="">Tous utilisateurs</option>{users.map((x) => x.userName && <option key={x.userName}>{x.userName}</option>)}</select>
        <input type="date" name="from" defaultValue={sp.from ?? ""} className="input" />
        <input type="date" name="to" defaultValue={sp.to ?? inputDate(new Date())} className="input" />
        <button className="btn-primary">Filtrer</button>
      </form>
      <div className="card overflow-hidden">
        {rows.length === 0 ? <Empty icon={History} title="Aucune entrée" /> : (
          <div className="overflow-x-auto"><table className="table">
            <thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Module</th><th>Détails</th></tr></thead>
            <tbody>{rows.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap text-slate-500">{fmtDateTime(l.createdAt)}</td>
                <td>{l.userName ?? "—"}</td>
                <td><Badge cls={ACTION_CLS[l.action]}>{l.action}</Badge></td>
                <td>{l.entityId && LINK[l.entity] && l.action !== "SUPPRESSION" ? <Link href={LINK[l.entity] + l.entityId} className="text-brand-700 hover:underline">{l.entity}</Link> : l.entity}</td>
                <td className="text-xs text-slate-600 max-w-md break-words">{l.details}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} base={`/historique?${qs}`} />
      </div>
    </div>
  );
}
