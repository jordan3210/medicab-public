"use client";
import { useActionState } from "react";
import { Upload, RotateCcw } from "lucide-react";
import { importData, restoreBackup } from "./actions";

function Result({ s }: { s: { ok?: string; error?: string; details?: string[] } | null }) {
  if (!s) return null;
  return (
    <div className={`rounded-xl p-3 text-sm ${s.error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-800"}`}>
      {s.error ?? s.ok}
      {s.details && s.details.length > 0 && <ul className="mt-2 list-disc pl-5 text-xs text-slate-600">{s.details.map((d) => <li key={d}>{d}</li>)}</ul>}
    </div>
  );
}

export function ImportForm() {
  const [state, action, pending] = useActionState(importData, null);
  return (
    <form action={action} className="space-y-3">
      <div className="grid sm:grid-cols-3 gap-3">
        <select name="entity" className="input"><option value="patients">Patients</option><option value="stock">Produits / stock</option></select>
        <input type="file" name="file" accept=".csv,.xlsx,.txt" required className="input sm:col-span-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-700" />
      </div>
      <button disabled={pending} className="btn-primary"><Upload size={16} />{pending ? "Import en cours…" : "Importer"}</button>
      <Result s={state} />
    </form>
  );
}

export function RestoreForm({ files }: { files: string[] }) {
  const [state, action, pending] = useActionState(restoreBackup, null);
  return (
    <form action={action} className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="label">Fichier de sauvegarde (.json)</label><input type="file" name="file" accept=".json" className="input" /></div>
        <div><label className="label">…ou une sauvegarde du serveur</label>
          <select name="serverFile" className="input"><option value="">—</option>{files.map((f) => <option key={f}>{f}</option>)}</select></div>
      </div>
      <div><label className="label">Tapez RESTAURER pour confirmer (remplace toutes les données actuelles)</label><input name="confirm" className="input sm:w-64" autoComplete="off" /></div>
      <button disabled={pending} className="btn-danger"><RotateCcw size={16} />{pending ? "Restauration…" : "Restaurer"}</button>
      <Result s={state} />
    </form>
  );
}
