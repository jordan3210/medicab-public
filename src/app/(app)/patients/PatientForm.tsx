import type { Patient } from "@prisma/client";
import { Field } from "@/components/ui";
import SubmitButton from "@/components/SubmitButton";
import { INSURANCES, inputDate } from "@/lib/utils";
import Link from "next/link";

export default function PatientForm({ action, p, showMedical = true }: { action: (fd: FormData) => Promise<void>; p?: Patient | null; showMedical?: boolean }) {
  return (
    <form action={action} className="space-y-6">
      <div className="card p-5">
        <h2 className="font-semibold mb-4">Identité</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Nom *"><input name="lastName" required defaultValue={p?.lastName} className="input" /></Field>
          <Field label="Prénom *"><input name="firstName" required defaultValue={p?.firstName} className="input" /></Field>
          <Field label="Sexe">
            <select name="gender" defaultValue={p?.gender ?? "F"} className="input"><option value="F">Femme</option><option value="M">Homme</option></select>
          </Field>
          <Field label="Date de naissance"><input type="date" name="birthDate" defaultValue={inputDate(p?.birthDate)} className="input" /></Field>
          <Field label="CIN"><input name="cin" defaultValue={p?.cin ?? ""} className="input" /></Field>
          <Field label="Profession"><input name="profession" defaultValue={p?.profession ?? ""} className="input" /></Field>
        </div>
      </div>
      <div className="card p-5">
        <h2 className="font-semibold mb-4">Coordonnées & couverture</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Téléphone"><input name="phone" type="tel" defaultValue={p?.phone ?? ""} className="input" placeholder="06…" /></Field>
          <Field label="Email"><input name="email" type="email" defaultValue={p?.email ?? ""} className="input" /></Field>
          <Field label="Ville"><input name="city" defaultValue={p?.city ?? ""} className="input" /></Field>
          <Field label="Adresse" className="sm:col-span-2 lg:col-span-3"><input name="address" defaultValue={p?.address ?? ""} className="input" /></Field>
          <Field label="Couverture">
            <select name="insurance" defaultValue={p?.insurance ?? "Aucune"} className="input">{INSURANCES.map((i) => <option key={i}>{i}</option>)}</select>
          </Field>
          <Field label="N° d'immatriculation"><input name="insuranceNumber" defaultValue={p?.insuranceNumber ?? ""} className="input" /></Field>
          <Field label="Groupe sanguin">
            <select name="bloodGroup" defaultValue={p?.bloodGroup ?? ""} className="input">
              <option value="">—</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => <option key={g}>{g}</option>)}
            </select>
          </Field>
        </div>
      </div>
      {showMedical && (
        <div className="card p-5">
          <h2 className="font-semibold mb-4">Dossier médical</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Allergies"><textarea name="allergies" rows={2} defaultValue={p?.allergies ?? ""} className="input" /></Field>
            <Field label="Maladies chroniques"><textarea name="chronicDiseases" rows={2} defaultValue={p?.chronicDiseases ?? ""} className="input" /></Field>
            <Field label="Antécédents médicaux"><textarea name="medicalHistory" rows={3} defaultValue={p?.medicalHistory ?? ""} className="input" /></Field>
            <Field label="Antécédents chirurgicaux"><textarea name="surgicalHistory" rows={3} defaultValue={p?.surgicalHistory ?? ""} className="input" /></Field>
            <Field label="Antécédents familiaux"><textarea name="familyHistory" rows={2} defaultValue={p?.familyHistory ?? ""} className="input" /></Field>
            <Field label="Traitement en cours"><textarea name="currentTreatment" rows={2} defaultValue={p?.currentTreatment ?? ""} className="input" /></Field>
          </div>
        </div>
      )}
      {!showMedical && p && (
        <>
          {(["allergies", "chronicDiseases", "medicalHistory", "surgicalHistory", "familyHistory", "currentTreatment"] as const).map((k) => (
            <input key={k} type="hidden" name={k} defaultValue={p[k] ?? ""} />
          ))}
        </>
      )}
      <div className="card p-5">
        <Field label="Notes administratives"><textarea name="notes" rows={2} defaultValue={p?.notes ?? ""} className="input" /></Field>
      </div>
      <div className="flex justify-end gap-2">
        <Link href={p ? `/patients/${p.id}` : "/patients"} className="btn-secondary">Annuler</Link>
        <SubmitButton>{p ? "Enregistrer les modifications" : "Créer le patient"}</SubmitButton>
      </div>
    </form>
  );
}
