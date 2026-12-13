import { PageHeader } from "@/components/ui";
import { requireUser, can } from "@/lib/auth";
import PatientForm from "../PatientForm";
import { createPatient } from "../actions";

export default async function NewPatient() {
  const u = await requireUser();
  return (
    <div className="max-w-5xl">
      <PageHeader title="Nouveau patient" subtitle="Le numéro de dossier est attribué automatiquement" />
      <PatientForm action={createPatient} showMedical={can(u.role, "medical")} />
    </div>
  );
}
