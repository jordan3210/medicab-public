import Link from "next/link";
import { Package, Plus, Download, AlertTriangle, Clock, Coins, History } from "lucide-react";
import { addDays } from "date-fns";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Badge, Empty, StatCard } from "@/components/ui";
import { fmtDate, fmtMoney, PRODUCT_CATEGORIES, cn } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export default async function Stock({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; alerte?: string; arch?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const s = await getSettings();
  const where: Prisma.ProductWhereInput = { archived: sp.arch === "1" };
  if (sp.cat) where.category = sp.cat;
  if (sp.q) where.OR = [{ name: { contains: sp.q } }, { sku: { contains: sp.q } }, { supplier: { contains: sp.q } }];
  let products = await db.product.findMany({ where, orderBy: { name: "asc" } });
  const soon = addDays(new Date(), 60);
  const all = await db.product.findMany({ where: { archived: false } });
  const lowCount = all.filter((p) => p.quantity <= p.minQuantity).length;
  const expCount = all.filter((p) => p.expiryDate && p.expiryDate <= soon).length;
  const value = all.reduce((a, p) => a + p.quantity * p.unitCost, 0);
  if (sp.alerte === "seuil") products = products.filter((p) => p.quantity <= p.minQuantity);
  if (sp.alerte === "peremption") products = products.filter((p) => p.expiryDate && p.expiryDate <= soon);

  return (
    <div>
      <PageHeader title="Stock" subtitle={`${all.length} produits actifs`}
        actions={<>
          <Link href="/stock/mouvements" className="btn-secondary"><History size={16} />Mouvements</Link>
          <a href="/api/export/stock?format=xlsx" className="btn-secondary"><Download size={16} />Excel</a>
          <Link href="/stock/nouveau" className="btn-primary"><Plus size={16} />Nouveau produit</Link>
        </>} />
      <div className="grid sm:grid-cols-3 gap-4 mb-4">
        <StatCard label="Sous le seuil" value={lowCount} icon={AlertTriangle} tone="rose" href="/stock?alerte=seuil" />
        <StatCard label="Péremption < 60 j" value={expCount} icon={Clock} tone="amber" href="/stock?alerte=peremption" />
        <StatCard label="Valeur du stock" value={fmtMoney(value, s.currency)} icon={Coins} tone="violet" />
      </div>
      <form className="card p-3 mb-4 flex flex-col sm:flex-row gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Produit, référence, fournisseur…" className="input flex-1" />
        <select name="cat" defaultValue={sp.cat ?? ""} className="input sm:w-44"><option value="">Toutes catégories</option>{PRODUCT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select name="alerte" defaultValue={sp.alerte ?? ""} className="input sm:w-44"><option value="">Tous</option><option value="seuil">Sous le seuil</option><option value="peremption">Péremption proche</option></select>
        <select name="arch" defaultValue={sp.arch ?? ""} className="input sm:w-32"><option value="">Actifs</option><option value="1">Archivés</option></select>
        <button className="btn-primary">Filtrer</button>
      </form>
      <div className="card overflow-hidden">
        {products.length === 0 ? <Empty icon={Package} title="Aucun produit" /> : (
          <div className="overflow-x-auto"><table className="table">
            <thead><tr><th>Produit</th><th className="hidden md:table-cell">Catégorie</th><th className="text-right">Stock</th><th className="text-right hidden sm:table-cell">Seuil</th><th className="hidden md:table-cell">Péremption</th><th className="text-right hidden lg:table-cell">Valeur</th></tr></thead>
            <tbody>{products.map((p) => {
              const low = p.quantity <= p.minQuantity;
              const exp = p.expiryDate && p.expiryDate <= soon;
              return (
                <tr key={p.id}>
                  <td><Link href={`/stock/${p.id}`} className="font-medium hover:text-brand-700">{p.name}</Link>{p.supplier && <p className="text-xs text-slate-500">{p.supplier}</p>}</td>
                  <td className="hidden md:table-cell"><Badge>{p.category}</Badge></td>
                  <td className={cn("text-right font-semibold", low && "text-rose-600")}>{p.quantity} <span className="text-xs font-normal text-slate-500">{p.unit}</span></td>
                  <td className="text-right text-slate-500 hidden sm:table-cell">{p.minQuantity}</td>
                  <td className="hidden md:table-cell">{p.expiryDate ? <span className={cn(exp && "text-amber-700 font-medium")}>{fmtDate(p.expiryDate)}</span> : "—"}</td>
                  <td className="text-right hidden lg:table-cell">{fmtMoney(p.quantity * p.unitCost, s.currency)}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
