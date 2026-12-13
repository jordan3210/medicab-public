import type { Settings } from "@prisma/client";
import { fmtDate } from "./utils";

export function reminderMessage(s: Settings, a: { start: Date; patient: { firstName: string; lastName: string; gender?: string } }) {
  const civ = a.patient.gender === "M" ? "M." : "Mme";
  return s.reminderTemplate
    .replaceAll("{patient}", `${civ} ${a.patient.lastName}`)
    .replaceAll("{prenom}", a.patient.firstName)
    .replaceAll("{cabinet}", s.cabinetName)
    .replaceAll("{medecin}", s.doctorName)
    .replaceAll("{date}", fmtDate(a.start, "EEEE d MMMM"))
    .replaceAll("{heure}", fmtDate(a.start, "HH:mm"))
    .replaceAll("{telephone}", s.phone);
}
