import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Badge } from "@/components/ui";
import { fmtDateTime } from "@/lib/utils";

export default async function Movements() {
  await requireUser();
  const rows = await db.stockMovement.findMany({ orderBy: { date: "desc" }, take: 300, include: { product: true, user: { select: { name: true } } } });
  return (
    <div>
      <PageHeader title="Mouvements de stock" subtitle="300 derniers mouvements" actions={<a href="/api/export/mouvements?format=xlsx" className="btn-secondary">Export Excel</a>} />
      <div className="card overflow-x-auto"><table className="table">
        <thead><tr><th>Date</th><th>Produit</th><th>Type</th><th className="text-right">Qté</th><th>Motif</th><th>Par</th></tr></thead>
        <tbody>{rows.map((m) => (
          <tr key={m.id}><td className="text-slate-500 whitespace-nowrap">{fmtDateTime(m.date)}</td><td><Link href={`/stock/${m.productId}`} className="hover:text-brand-700">{m.product.name}</Link></td>
            <td><Badge cls={m.type === "ENTREE" ? "bg-emerald-100 text-emerald-700" : m.type === "SORTIE" ? "bg-amber-100 text-amber-800" : "bg-sky-100 text-sky-700"}>{m.type}</Badge></td>
            <td className="text-right">{m.quantity}</td><td>{m.reason ?? "—"}</td><td className="text-slate-500">{m.user?.name ?? "—"}</td></tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
