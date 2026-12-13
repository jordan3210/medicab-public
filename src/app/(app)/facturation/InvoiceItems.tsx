"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

type It = { description: string; quantity: number; unitPrice: number };
export default function InvoiceItems({ initial, currency, presets }: { initial: It[]; currency: string; presets: { label: string; price: number }[] }) {
  const [items, setItems] = useState<It[]>(initial);
  const total = items.reduce((a, i) => a + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const set = (i: number, k: keyof It, v: string) => setItems(items.map((x, j) => (j === i ? { ...x, [k]: k === "description" ? v : Number(v.replace(",", ".")) } : x)));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5 mb-2">
        {presets.map((p) => (
          <button key={p.label} type="button" onClick={() => setItems([...items.filter((x) => x.description), { description: p.label, quantity: 1, unitPrice: p.price }])} className="btn-secondary btn-sm">+ {p.label}</button>
        ))}
      </div>
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-12 gap-2">
          <input name="description" value={it.description} onChange={(e) => set(i, "description", e.target.value)} placeholder="Désignation" className="input col-span-6" />
          <input name="quantity" value={it.quantity} onChange={(e) => set(i, "quantity", e.target.value)} inputMode="decimal" className="input col-span-2" />
          <input name="unitPrice" value={it.unitPrice} onChange={(e) => set(i, "unitPrice", e.target.value)} inputMode="decimal" className="input col-span-3" />
          <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))} className="btn-ghost col-span-1 text-rose-600"><Trash2 size={15} /></button>
        </div>
      ))}
      <div className="flex justify-between items-center pt-2">
        <button type="button" onClick={() => setItems([...items, { description: "", quantity: 1, unitPrice: 0 }])} className="btn-ghost btn-sm"><Plus size={14} />Ligne</button>
        <p className="text-lg font-semibold">Total : {total.toLocaleString("fr-FR")} {currency}</p>
      </div>
    </div>
  );
}
