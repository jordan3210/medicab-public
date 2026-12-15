"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, date } from "@/lib/utils";

export async function nextFileNumber() {
  const last = await db.patient.findFirst({ where: { fileNumber: { startsWith: "P" } }, orderBy: { fileNumber: "desc" } });
  const n = last ? parseInt(last.fileNumber.slice(1)) || 0 : 0;
  return `P${String(n + 1).padStart(5, "0")}`;
}

const MEDICAL_KEYS = ["allergies", "chronicDiseases", "medicalHistory", "surgicalHistory", "familyHistory", "currentTreatment"] as const;

/** Champs du formulaire. Sans droit médical (Secrétaire), les antécédents ne sont ni lus ni modifiés. */
function patientData(fd: FormData, medical: boolean) {
  const all = {
    firstName: str(fd, "firstName") ?? "",
    lastName: str(fd, "lastName") ?? "",
    gender: str(fd, "gender") ?? "F",
    birthDate: date(fd, "birthDate"),
    cin: str(fd, "cin"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    address: str(fd, "address"),
    city: str(fd, "city"),
    profession: str(fd, "profession"),
    insurance: str(fd, "insurance") ?? "Aucune",
    insuranceNumber: str(fd, "insuranceNumber"),
    bloodGroup: str(fd, "bloodGroup"),
    allergies: str(fd, "allergies"),
    chronicDiseases: str(fd, "chronicDiseases"),
    medicalHistory: str(fd, "medicalHistory"),
    surgicalHistory: str(fd, "surgicalHistory"),
    familyHistory: str(fd, "familyHistory"),
    currentTreatment: str(fd, "currentTreatment"),
    notes: str(fd, "notes"),
  };
  if (!medical) for (const k of MEDICAL_KEYS) delete (all as Partial<typeof all>)[k];
  return all;
}

export async function createPatient(fd: FormData) {
  const u = await requireUser();
  const data = patientData(fd, can(u.role, "medical"));
  if (!data.firstName || !data.lastName) throw new Error("Nom et prénom obligatoires");
  const p = await db.patient.create({ data: { ...data, fileNumber: await nextFileNumber() } });
  await audit("CREATION", "Patient", p.id, `${p.lastName} ${p.firstName} (${p.fileNumber})`);
  revalidatePath("/patients");
  redirect(`/patients/${p.id}`);
}

export async function updatePatient(id: string, fd: FormData) {
  const u = await requireUser();
  const before = await db.patient.findUniqueOrThrow({ where: { id } });
  const data = patientData(fd, can(u.role, "medical"));
  const p = await db.patient.update({ where: { id }, data });
  const changed = Object.keys(data).filter((k) => String((before as Record<string, unknown>)[k] ?? "") !== String((data as Record<string, unknown>)[k] ?? ""));
  await audit("MODIFICATION", "Patient", id, { patient: `${p.lastName} ${p.firstName}`, champs: changed });
  revalidatePath(`/patients/${id}`);
  redirect(`/patients/${id}`);
}

export async function toggleArchivePatient(id: string) {
  await requireUser();
  const p = await db.patient.findUniqueOrThrow({ where: { id } });
  await db.patient.update({ where: { id }, data: { archived: !p.archived } });
  await audit("MODIFICATION", "Patient", id, p.archived ? "Désarchivé" : "Archivé");
  revalidatePath(`/patients/${id}`);
}

export async function deletePatient(id: string) {
  await requireUser("admin");
  const p = await db.patient.delete({ where: { id } });
  await audit("SUPPRESSION", "Patient", id, `${p.lastName} ${p.firstName} (${p.fileNumber}) et tout son dossier`);
  revalidatePath("/patients");
  redirect("/patients");
}
