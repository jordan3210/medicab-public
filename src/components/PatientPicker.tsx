"use client";
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

type P = { id: string; firstName: string; lastName: string; fileNumber: string; phone: string | null };

export default function PatientPicker({ name = "patientId", initial, required = true }: { name?: string; initial?: P | null; required?: boolean }) {
  const [sel, setSel] = useState<P | null>(initial ?? null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<P[]>([]);
  useEffect(() => {
    if (!q) { setRes([]); return; }
    const t = setTimeout(() => fetch(`/api/patients/search?q=${encodeURIComponent(q)}`).then((r) => r.json()).then(setRes), 200);
    return () => clearTimeout(t);
  }, [q]);
  if (sel)
    return (
      <div className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 px-3 py-2">
        <input type="hidden" name={name} value={sel.id} />
        <div className="text-sm"><b>{sel.lastName.toUpperCase()} {sel.firstName}</b> <span className="text-slate-500">· {sel.fileNumber}{sel.phone ? ` · ${sel.phone}` : ""}</span></div>
        <button type="button" onClick={() => setSel(null)} className="btn-ghost p-1"><X size={16} /></button>
      </div>
    );
  return (
    <div className="relative">
      <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un patient (nom, téléphone, n° dossier)…" className="input pl-9" required={required} />
      {res.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full card max-h-64 overflow-y-auto py-1">
          {res.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => { setSel(p); setQ(""); }} className="w-full text-left px-3 py-2 text-sm hover:bg-brand-50">
                <b>{p.lastName.toUpperCase()} {p.firstName}</b> <span className="text-slate-500">· {p.fileNumber}{p.phone ? ` · ${p.phone}` : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
