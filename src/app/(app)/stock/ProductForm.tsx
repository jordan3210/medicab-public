import type { Product } from "@prisma/client";
import Link from "next/link";
import { Field } from "@/components/ui";
import SubmitButton from "@/components/SubmitButton";
import { PRODUCT_CATEGORIES, inputDate } from "@/lib/utils";

export default function ProductForm({ action, p }: { action: (fd: FormData) => Promise<void>; p?: Product }) {
  return (
    <form action={action} className="card p-5 space-y-4">
      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Désignation *" className="sm:col-span-2"><input name="name" required defaultValue={p?.name} className="input" /></Field>
        <Field label="Référence / code"><input name="sku" defaultValue={p?.sku ?? ""} className="input" /></Field>
        <Field label="Catégorie"><select name="category" defaultValue={p?.category ?? "Consommable"} className="input">{PRODUCT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Unité"><input name="unit" defaultValue={p?.unit ?? "unité"} className="input" /></Field>
        {!p && <Field label="Quantité initiale"><input name="quantity" inputMode="decimal" defaultValue={0} className="input" /></Field>}
        <Field label="Seuil d'alerte"><input name="minQuantity" inputMode="decimal" defaultValue={p?.minQuantity ?? 0} className="input" /></Field>
        <Field label="Coût unitaire"><input name="unitCost" inputMode="decimal" defaultValue={p?.unitCost ?? 0} className="input" /></Field>
        <Field label="Fournisseur"><input name="supplier" defaultValue={p?.supplier ?? ""} className="input" /></Field>
        <Field label="Emplacement"><input name="location" defaultValue={p?.location ?? ""} className="input" placeholder="Armoire A, frigo…" /></Field>
        <Field label="Date de péremption"><input type="date" name="expiryDate" defaultValue={inputDate(p?.expiryDate)} className="input" /></Field>
        <Field label="N° de lot"><input name="lotNumber" defaultValue={p?.lotNumber ?? ""} className="input" /></Field>
        <Field label="Notes" className="sm:col-span-3"><textarea name="notes" rows={2} defaultValue={p?.notes ?? ""} className="input" /></Field>
      </div>
      <div className="flex justify-end gap-2"><Link href={p ? `/stock/${p.id}` : "/stock"} className="btn-secondary">Annuler</Link><SubmitButton>{p ? "Enregistrer" : "Créer le produit"}</SubmitButton></div>
    </form>
  );
}
