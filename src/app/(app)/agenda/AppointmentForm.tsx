"use client";
import { useState } from "react";
import Link from "next/link";
import PatientPicker from "@/components/PatientPicker";
import SubmitButton from "@/components/SubmitButton";
import { APPT_TYPES, APPT_STATUS } from "@/lib/utils";

export default function AppointmentForm({ action, patient, start, duration, type, reason, notes, status, isEdit, cancelHref }: {
  action: (fd: FormData) => Promise<void>;
  patient?: { id: string; firstName: string; lastName: string; fileNumber: string; phone: string | null } | null;
  start: string; duration: number; type?: string; reason?: string | null; notes?: string | null; status?: string; isEdit?: boolean; cancelHref: string;
}) {
  const [quick, setQuick] = useState(false);
  return (
    <form action={action} className="card p-5 space-y-4">
      {!isEdit && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="label mb-0">Patient *</label>
            <button type="button" onClick={() => setQuick(!quick)} className="text-xs text-brand-700 hover:underline">{quick ? "Choisir un patient existant" : "+ Nouveau patient (création rapide)"}</button>
          </div>
          {quick ? (
            <div className="grid sm:grid-cols-4 gap-2 rounded-xl bg-brand-50/50 p-3">
              <input name="newLastName" placeholder="Nom *" required className="input" />
              <input name="newFirstName" placeholder="Prénom" className="input" />
              <input name="newPhone" placeholder="Téléphone" className="input" />
              <select name="newGender" className="input"><option value="F">Femme</option><option value="M">Homme</option></select>
            </div>
          ) : <PatientPicker initial={patient} />}
        </div>
      )}
      {isEdit && patient && <p className="font-medium">{patient.lastName.toUpperCase()} {patient.firstName}</p>}
      <div className="grid sm:grid-cols-3 gap-4">
        <div><label className="label">Date et heure *</label><input type="datetime-local" name="start" required defaultValue={start} className="input" /></div>
        <div><label className="label">Durée (min)</label><input type="number" name="duration" min={5} step={5} defaultValue={duration} className="input" /></div>
        <div><label className="label">Type</label><select name="type" defaultValue={type ?? "Consultation"} className="input">{APPT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label">Motif</label><input name="reason" defaultValue={reason ?? ""} className="input" /></div>
        <div><label className="label">Statut</label>
          <select name="status" defaultValue={status ?? "PLANIFIE"} className="input">{Object.entries(APPT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        </div>
        <div className="sm:col-span-3"><label className="label">Notes</label><textarea name="notes" rows={2} defaultValue={notes ?? ""} className="input" /></div>
      </div>
      <div className="flex justify-end gap-2">
        <Link href={cancelHref} className="btn-secondary">Annuler</Link>
        <SubmitButton>{isEdit ? "Enregistrer" : "Créer le rendez-vous"}</SubmitButton>
      </div>
    </form>
  );
}
