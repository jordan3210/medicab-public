import { clsx, type ClassValue } from "clsx";
import { format, differenceInYears } from "date-fns";
import { fr } from "date-fns/locale";

export function cn(...c: ClassValue[]) {
  return clsx(c);
}
export function fmtDate(d?: Date | string | null, f = "dd/MM/yyyy") {
  if (!d) return "—";
  return format(new Date(d), f, { locale: fr });
}
export function fmtDateTime(d?: Date | string | null) {
  return fmtDate(d, "dd/MM/yyyy HH:mm");
}
export function fmtMoney(n: number, currency = "MAD") {
  return new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 2 }).format(n || 0) + " " + currency;
}
export function age(d?: Date | string | null) {
  if (!d) return null;
  return differenceInYears(new Date(), new Date(d));
}
export function fullName(p: { firstName: string; lastName: string }) {
  return `${p.lastName.toUpperCase()} ${p.firstName}`;
}
/** Lit un champ de formulaire : chaîne vide → null */
export function str(fd: FormData, k: string) {
  const v = fd.get(k);
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}
export function num(fd: FormData, k: string) {
  const s = str(fd, k);
  if (s == null) return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
export function int(fd: FormData, k: string) {
  const n = num(fd, k);
  return n == null ? null : Math.round(n);
}
export function date(fd: FormData, k: string) {
  const s = str(fd, k);
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
/** Valeur pour <input type="date"> */
export function inputDate(d?: Date | null) {
  if (!d) return "";
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
export function inputDateTime(d?: Date | null) {
  if (!d) return "";
  const x = new Date(d);
  return `${inputDate(x)}T${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`;
}

export const APPT_STATUS: Record<string, { label: string; cls: string }> = {
  PLANIFIE: { label: "Planifié", cls: "bg-slate-100 text-slate-700" },
  CONFIRME: { label: "Confirmé", cls: "bg-sky-100 text-sky-700" },
  ARRIVE: { label: "En salle d'attente", cls: "bg-amber-100 text-amber-800" },
  TERMINE: { label: "Terminé", cls: "bg-emerald-100 text-emerald-700" },
  ANNULE: { label: "Annulé", cls: "bg-rose-100 text-rose-700" },
  ABSENT: { label: "Absent", cls: "bg-zinc-200 text-zinc-700" },
};
export const INVOICE_STATUS: Record<string, { label: string; cls: string }> = {
  IMPAYEE: { label: "Impayée", cls: "bg-rose-100 text-rose-700" },
  PARTIELLE: { label: "Partielle", cls: "bg-amber-100 text-amber-800" },
  PAYEE: { label: "Payée", cls: "bg-emerald-100 text-emerald-700" },
  ANNULEE: { label: "Annulée", cls: "bg-zinc-200 text-zinc-700" },
};
export const REMINDER_STATUS: Record<string, { label: string; cls: string }> = {
  A_FAIRE: { label: "À faire", cls: "bg-amber-100 text-amber-800" },
  ENVOYE: { label: "Envoyé", cls: "bg-sky-100 text-sky-700" },
  FAIT: { label: "Fait", cls: "bg-emerald-100 text-emerald-700" },
  ANNULE: { label: "Annulé", cls: "bg-zinc-200 text-zinc-700" },
};
export const INSURANCES = ["Aucune", "CNSS", "CNOPS", "AMO", "Privée"];
export const PAYMENT_METHODS = ["Espèces", "Carte", "Chèque", "Virement", "Assurance"];
export const PRODUCT_CATEGORIES = ["Médicament", "Consommable", "Matériel", "Vaccin", "Autre"];
export const APPT_TYPES = ["Consultation", "Contrôle", "Urgence", "Acte", "Téléconsultation"];

/** Normalise un numéro marocain pour WhatsApp (06… → 2126…) */
/** Lien WhatsApp. En mode découverte, aucun numéro n'est utilisé (les patients sont fictifs) : WhatsApp laisse choisir le destinataire. */
export function waLink(phone: string | null | undefined, text: string | undefined, demo: boolean) {
  const num = demo ? "" : waPhone(phone);
  if (num === null) return null;
  return `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function waPhone(phone?: string | null) {
  if (!phone) return null;
  let p = phone.replace(/[^\d+]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("0")) p = "212" + p.slice(1);
  return p;
}
