import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { requireUser, can } from "@/lib/auth";
import { db } from "@/lib/db";
import PatientForm from "../../PatientForm";
import { updatePatient } from "../../actions";
import { fullName } from "@/lib/utils";

export default async function EditPatient({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const p = await db.patient.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <div className="max-w-5xl">
      <PageHeader title={`Modifier — ${fullName(p)}`} subtitle={`Dossier ${p.fileNumber}`} />
      <PatientForm action={updatePatient.bind(null, id)} p={p} showMedical={can(u.role, "medical")} />
    </div>
  );
}
