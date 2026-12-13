"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Pill } from "lucide-react";
import PatientPicker from "@/components/PatientPicker";
import SubmitButton from "@/components/SubmitButton";

type Item = { medication: string; dosage?: string | null; frequency?: string | null; duration?: string | null; instructions?: string | null };
type C = Partial<{
  date: string; reason: string | null; symptoms: string | null; examination: string | null; weight: number | null; height: number | null;
  temperature: number | null; bpSystolic: number | null; bpDiastolic: number | null; pulse: number | null; glycemia: number | null;
  diagnosis: string | null; treatment: string | null; notes: string | null; fee: number; nextVisit: string;
}>;

export default function ConsultationForm({
  action, patient, appointmentId, initial, items: initItems, rxNotes, fee, medList, isEdit, currency, cancelHref,
}: {
  action: (fd: FormData) => Promise<void>;
  patient?: { id: string; firstName: string; lastName: string; fileNumber: string; phone: string | null } | null;
  appointmentId?: string; initial?: C; items?: Item[]; rxNotes?: string | null; fee: number; medList: string[]; isEdit?: boolean; currency: string; cancelHref: string;
}) {
  const [items, setItems] = useState<Item[]>(initItems?.length ? initItems : []);
  const [w, setW] = useState(initial?.weight ?? "");
  const [h, setH] = useState(initial?.height ?? "");
  const bmi = Number(w) && Number(h) ? (Number(w) / (Number(h) / 100) ** 2).toFixed(1) : null;
  const v = (k: keyof C) => (initial?.[k] ?? "") as string | number;

  return (
    <form action={action} className="space-y-6">
      {appointmentId && <input type="hidden" name="appointmentId" value={appointmentId} />}
      <datalist id="meds">{medList.map((m) => <option key={m} value={m} />)}</datalist>
      <div className="card p-5 grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className="label">Patient *</label>
          {isEdit ? <p className="font-medium py-2">{patient?.lastName.toUpperCase()} {patient?.firstName}</p> : <PatientPicker initial={patient} />}
        </div>
        <div><label className="label">Date</label><input type="datetime-local" name="date" defaultValue={v("date")} className="input" /></div>
        <div className="sm:col-span-3"><label className="label">Motif de consultation</label><input name="reason" defaultValue={v("reason")} className="input" placeholder="Ex : fièvre depuis 3 jours" /></div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-4">Constantes</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <div><label className="label">Poids (kg)</label><input name="weight" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} className="input" /></div>
          <div><label className="label">Taille (cm)</label><input name="height" inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} className="input" /></div>
          <div><label className="label">IMC</label><div className="input bg-slate-50 text-slate-600">{bmi ?? "—"}</div></div>
          <div><label className="label">T° (°C)</label><input name="temperature" inputMode="decimal" defaultValue={v("temperature")} className="input" /></div>
          <div><label className="label">TA systolique</label><input name="bpSystolic" inputMode="numeric" defaultValue={v("bpSystolic")} className="input" placeholder="120" /></div>
          <div><label className="label">TA diastolique</label><input name="bpDiastolic" inputMode="numeric" defaultValue={v("bpDiastolic")} className="input" placeholder="80" /></div>
          <div><label className="label">Pouls (bpm)</label><input name="pulse" inputMode="numeric" defaultValue={v("pulse")} className="input" /></div>
          <div><label className="label">Glycémie (g/L)</label><input name="glycemia" inputMode="decimal" defaultValue={v("glycemia")} className="input" /></div>
        </div>
      </div>

      <div className="card p-5 grid sm:grid-cols-2 gap-4">
        <div><label className="label">Symptômes / anamnèse</label><textarea name="symptoms" rows={4} defaultValue={v("symptoms")} className="input" /></div>
        <div><label className="label">Examen clinique</label><textarea name="examination" rows={4} defaultValue={v("examination")} className="input" /></div>
        <div><label className="label">Diagnostic</label><textarea name="diagnosis" rows={2} defaultValue={v("diagnosis")} className="input" /></div>
        <div><label className="label">Conduite à tenir / examens demandés</label><textarea name="treatment" rows={2} defaultValue={v("treatment")} className="input" /></div>
        <div className="sm:col-span-2"><label className="label">Notes privées</label><textarea name="notes" rows={2} defaultValue={v("notes")} className="input" /></div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2"><Pill size={18} className="text-brand-600" />Ordonnance</h2>
          <button type="button" onClick={() => setItems([...items, { medication: "" }])} className="btn-secondary btn-sm"><Plus size={14} />Ajouter un médicament</button>
        </div>
        {items.length === 0 && <p className="text-sm text-slate-500">Aucun médicament. Cliquez sur « Ajouter un médicament ».</p>}
        <div className="space-y-3">
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-2 lg:grid-cols-12 gap-2 items-end rounded-xl bg-slate-50 p-3">
              <div className="col-span-2 lg:col-span-4"><label className="label">Médicament</label><input name="medication" list="meds" defaultValue={it.medication} className="input" required /></div>
              <div className="lg:col-span-2"><label className="label">Posologie</label><input name="dosage" defaultValue={it.dosage ?? ""} className="input" placeholder="1 cp" /></div>
              <div className="lg:col-span-2"><label className="label">Fréquence</label><input name="frequency" defaultValue={it.frequency ?? ""} className="input" placeholder="3 fois/jour" /></div>
              <div className="lg:col-span-1"><label className="label">Durée</label><input name="duration" defaultValue={it.duration ?? ""} className="input" placeholder="7 j" /></div>
              <div className="lg:col-span-2"><label className="label">Instructions</label><input name="instructions" defaultValue={it.instructions ?? ""} className="input" /></div>
              <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))} className="btn-danger lg:col-span-1 h-[38px]"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        {items.length > 0 && <div className="mt-3"><label className="label">Remarques ordonnance</label><input name="rxNotes" defaultValue={rxNotes ?? ""} className="input" /></div>}
      </div>

      <div className="card p-5 grid sm:grid-cols-3 gap-4 items-end">
        <div><label className="label">Honoraires ({currency})</label><input name="fee" inputMode="decimal" defaultValue={initial?.fee ?? fee} className="input" /></div>
        {!isEdit && (
          <>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="createInvoice" defaultChecked className="accent-brand-600" />Générer la facture</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="paidNow" defaultChecked className="accent-brand-600" />Payée maintenant</label>
            </div>
            <div><label className="label">Mode de paiement</label>
              <select name="method" className="input">{["Espèces", "Carte", "Chèque", "Virement", "Assurance"].map((m) => <option key={m}>{m}</option>)}</select>
            </div>
          </>
        )}
        <div className="sm:col-span-3"><label className="label">Prochain contrôle (crée un rendez-vous)</label><input type="datetime-local" name="nextVisit" defaultValue={v("nextVisit")} className="input sm:w-72" /></div>
      </div>

      <div className="flex justify-end gap-2">
        <Link href={cancelHref} className="btn-secondary">Annuler</Link>
        <SubmitButton>{isEdit ? "Enregistrer" : "Terminer la consultation"}</SubmitButton>
      </div>
    </form>
  );
}
