import { notFound } from "next/navigation";
import { Archive } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Section, Badge } from "@/components/ui";
import { fmtDate, fmtDateTime, fmtMoney, cn } from "@/lib/utils";
import ProductForm from "../ProductForm";
import { updateProduct, addMovement, toggleArchiveProduct } from "../actions";

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  await requireUser();
  const { id } = await params;
  const edit = (await searchParams).edit === "1";
  const s = await getSettings();
  const p = await db.product.findUnique({ where: { id }, include: { movements: { orderBy: { date: "desc" }, take: 100, include: { user: { select: { name: true } } } } } });
  if (!p) notFound();
  if (edit) return <div className="max-w-4xl"><PageHeader title={`Modifier — ${p.name}`} /><ProductForm action={updateProduct.bind(null, id)} p={p} /></div>;
  const low = p.quantity <= p.minQuantity;
  return (
    <div className="space-y-6">
      <PageHeader title={p.name} subtitle={`${p.category}${p.sku ? ` · ${p.sku}` : ""}${p.supplier ? ` · ${p.supplier}` : ""}`}
        actions={<><a href={`/stock/${id}?edit=1`} className="btn-secondary">Modifier</a>
          <form action={toggleArchiveProduct.bind(null, id)}><button className="btn-ghost"><Archive size={16} />{p.archived ? "Réactiver" : "Archiver"}</button></form></>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={cn("card p-4", low && "border-rose-300 bg-rose-50")}><p className="text-xs text-slate-500">En stock</p><p className="text-2xl font-semibold">{p.quantity} <span className="text-sm font-normal">{p.unit}</span></p>{low && <p className="text-xs text-rose-700">Sous le seuil ({p.minQuantity})</p>}</div>
        <div className="card p-4"><p className="text-xs text-slate-500">Valeur</p><p className="text-2xl font-semibold">{fmtMoney(p.quantity * p.unitCost, s.currency)}</p></div>
        <div className="card p-4"><p className="text-xs text-slate-500">Péremption</p><p className="text-lg font-semibold">{fmtDate(p.expiryDate)}</p>{p.lotNumber && <p className="text-xs text-slate-500">Lot {p.lotNumber}</p>}</div>
        <div className="card p-4"><p className="text-xs text-slate-500">Emplacement</p><p className="text-lg font-semibold">{p.location || "—"}</p></div>
      </div>
      <Section title="Mouvement de stock">
        <form action={addMovement.bind(null, id)} className="p-5 grid sm:grid-cols-6 gap-3 items-end">
          <div><label className="label">Type</label><select name="type" className="input"><option value="ENTREE">Entrée (réception)</option><option value="SORTIE">Sortie (utilisation)</option><option value="AJUSTEMENT">Inventaire (qté réelle)</option></select></div>
          <div><label className="label">Quantité</label><input name="quantity" inputMode="decimal" required className="input" /></div>
          <div className="sm:col-span-2"><label className="label">Motif</label><input name="reason" className="input" placeholder="Livraison, utilisé en soins, casse…" /></div>
          <div><label className="label">Nouvelle péremption</label><input type="date" name="expiryDate" className="input" /></div>
          <button className="btn-primary">Valider</button>
        </form>
      </Section>
      <Section title="Historique des mouvements">
        <div className="overflow-x-auto"><table className="table">
          <thead><tr><th>Date</th><th>Type</th><th className="text-right">Quantité</th><th>Motif</th><th>Par</th></tr></thead>
          <tbody>{p.movements.map((m) => (
            <tr key={m.id}><td className="text-slate-500">{fmtDateTime(m.date)}</td>
              <td><Badge cls={m.type === "ENTREE" ? "bg-emerald-100 text-emerald-700" : m.type === "SORTIE" ? "bg-amber-100 text-amber-800" : "bg-sky-100 text-sky-700"}>{m.type}</Badge></td>
              <td className="text-right font-medium">{m.type === "SORTIE" ? "−" : m.quantity > 0 ? "+" : ""}{m.quantity}</td><td>{m.reason ?? "—"}</td><td className="text-slate-500">{m.user?.name ?? "—"}</td></tr>
          ))}</tbody>
        </table></div>
      </Section>
    </div>
  );
}
