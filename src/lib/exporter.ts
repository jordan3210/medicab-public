import "server-only";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { db } from "./db";
import { fmtDate, fmtDateTime } from "./utils";

type Col = { header: string; get: (r: any) => unknown; width?: number }; // eslint-disable-line @typescript-eslint/no-explicit-any
type Spec = { title: string; load: (p: URLSearchParams) => Promise<unknown[]>; cols: Col[] };

function range(p: URLSearchParams, field = "date") {
  const from = p.get("from"), to = p.get("to");
  if (!from && !to) return {};
  return { [field]: { gte: from ? new Date(from) : undefined, lte: to ? new Date(to + "T23:59:59") : undefined } };
}
const d = (v: unknown) => (v ? fmtDate(v as Date) : "");
const dt = (v: unknown) => (v ? fmtDateTime(v as Date) : "");

export const PATIENT_COLS: Col[] = [
  { header: "N° dossier", get: (r) => r.fileNumber }, { header: "Nom", get: (r) => r.lastName, width: 18 }, { header: "Prénom", get: (r) => r.firstName, width: 18 },
  { header: "Sexe", get: (r) => r.gender }, { header: "Date de naissance", get: (r) => d(r.birthDate) }, { header: "CIN", get: (r) => r.cin },
  { header: "Téléphone", get: (r) => r.phone, width: 14 }, { header: "Email", get: (r) => r.email, width: 22 }, { header: "Adresse", get: (r) => r.address, width: 25 },
  { header: "Ville", get: (r) => r.city }, { header: "Profession", get: (r) => r.profession }, { header: "Couverture", get: (r) => r.insurance },
  { header: "N° immatriculation", get: (r) => r.insuranceNumber }, { header: "Groupe sanguin", get: (r) => r.bloodGroup }, { header: "Allergies", get: (r) => r.allergies, width: 20 },
  { header: "Maladies chroniques", get: (r) => r.chronicDiseases, width: 20 }, { header: "Antécédents médicaux", get: (r) => r.medicalHistory, width: 25 },
  { header: "Antécédents chirurgicaux", get: (r) => r.surgicalHistory, width: 25 }, { header: "Antécédents familiaux", get: (r) => r.familyHistory, width: 25 },
  { header: "Traitement en cours", get: (r) => r.currentTreatment, width: 25 }, { header: "Notes", get: (r) => r.notes, width: 25 }, { header: "Créé le", get: (r) => d(r.createdAt) },
];
/** Colonnes médicales : jamais exportées pour le rôle Secrétaire */
export const MEDICAL_PATIENT_HEADERS = new Set(["Groupe sanguin", "Allergies", "Maladies chroniques", "Antécédents médicaux", "Antécédents chirurgicaux", "Antécédents familiaux", "Traitement en cours"]);
export const PRODUCT_COLS: Col[] = [
  { header: "Désignation", get: (r) => r.name, width: 30 }, { header: "Référence", get: (r) => r.sku }, { header: "Catégorie", get: (r) => r.category },
  { header: "Unité", get: (r) => r.unit }, { header: "Quantité", get: (r) => r.quantity }, { header: "Seuil", get: (r) => r.minQuantity },
  { header: "Coût unitaire", get: (r) => r.unitCost }, { header: "Fournisseur", get: (r) => r.supplier, width: 18 }, { header: "Emplacement", get: (r) => r.location },
  { header: "Péremption", get: (r) => d(r.expiryDate) }, { header: "N° lot", get: (r) => r.lotNumber }, { header: "Notes", get: (r) => r.notes },
];

const pname = (r: any) => (r.patient ? `${r.patient.lastName} ${r.patient.firstName}` : ""); // eslint-disable-line @typescript-eslint/no-explicit-any

export const SPECS: Record<string, Spec> = {
  patients: { title: "Patients", load: () => db.patient.findMany({ orderBy: { lastName: "asc" } }), cols: PATIENT_COLS },
  consultations: {
    title: "Consultations", load: (p) => db.consultation.findMany({ where: range(p), include: { patient: true }, orderBy: { date: "desc" } }),
    cols: [
      { header: "Date", get: (r) => dt(r.date) }, { header: "N° dossier", get: (r) => r.patient.fileNumber }, { header: "Patient", get: pname, width: 24 },
      { header: "Motif", get: (r) => r.reason, width: 22 }, { header: "Diagnostic", get: (r) => r.diagnosis, width: 22 }, { header: "Poids", get: (r) => r.weight },
      { header: "Taille", get: (r) => r.height }, { header: "TA", get: (r) => (r.bpSystolic ? `${r.bpSystolic}/${r.bpDiastolic}` : "") }, { header: "Pouls", get: (r) => r.pulse },
      { header: "T°", get: (r) => r.temperature }, { header: "Glycémie", get: (r) => r.glycemia }, { header: "Examen", get: (r) => r.examination, width: 25 },
      { header: "Conduite à tenir", get: (r) => r.treatment, width: 25 }, { header: "Honoraires", get: (r) => r.fee },
    ],
  },
  ordonnances: {
    title: "Ordonnances", load: async (p) => (await db.prescription.findMany({ where: range(p), include: { patient: true, items: true }, orderBy: { date: "desc" } })).flatMap((rx) => rx.items.map((it) => ({ ...it, rx }))),
    cols: [
      { header: "Date", get: (r) => d(r.rx.date) }, { header: "Patient", get: (r) => pname(r.rx), width: 24 }, { header: "Médicament", get: (r) => r.medication, width: 26 },
      { header: "Posologie", get: (r) => r.dosage }, { header: "Fréquence", get: (r) => r.frequency }, { header: "Durée", get: (r) => r.duration }, { header: "Instructions", get: (r) => r.instructions },
    ],
  },
  rendezvous: {
    title: "Rendez-vous", load: (p) => db.appointment.findMany({ where: range(p, "start"), include: { patient: true }, orderBy: { start: "desc" } }),
    cols: [
      { header: "Début", get: (r) => dt(r.start) }, { header: "Fin", get: (r) => dt(r.end) }, { header: "Patient", get: pname, width: 24 }, { header: "Téléphone", get: (r) => r.patient.phone },
      { header: "Type", get: (r) => r.type }, { header: "Motif", get: (r) => r.reason, width: 22 }, { header: "Statut", get: (r) => r.status }, { header: "Rappel envoyé", get: (r) => (r.reminderSent ? "Oui" : "Non") },
    ],
  },
  factures: {
    title: "Factures", load: (p) => db.invoice.findMany({ where: range(p), include: { patient: true }, orderBy: { date: "desc" } }),
    cols: [
      { header: "N°", get: (r) => r.number }, { header: "Date", get: (r) => d(r.date) }, { header: "Patient", get: pname, width: 24 }, { header: "Couverture", get: (r) => r.patient.insurance },
      { header: "Total", get: (r) => r.total }, { header: "Réglé", get: (r) => r.paid }, { header: "Reste", get: (r) => r.total - r.paid }, { header: "Statut", get: (r) => r.status },
    ],
  },
  paiements: {
    title: "Paiements", load: (p) => db.payment.findMany({ where: range(p), include: { invoice: { include: { patient: true } } }, orderBy: { date: "desc" } }),
    cols: [
      { header: "Date", get: (r) => dt(r.date) }, { header: "Facture", get: (r) => r.invoice.number }, { header: "Patient", get: (r) => pname(r.invoice), width: 24 },
      { header: "Mode", get: (r) => r.method }, { header: "Référence", get: (r) => r.reference }, { header: "Montant", get: (r) => r.amount },
    ],
  },
  stock: { title: "Stock", load: () => db.product.findMany({ where: { archived: false }, orderBy: { name: "asc" } }), cols: [...PRODUCT_COLS, { header: "Valeur", get: (r) => r.quantity * r.unitCost }] },
  mouvements: {
    title: "Mouvements de stock", load: (p) => db.stockMovement.findMany({ where: range(p), include: { product: true, user: true }, orderBy: { date: "desc" } }),
    cols: [{ header: "Date", get: (r) => dt(r.date) }, { header: "Produit", get: (r) => r.product.name, width: 28 }, { header: "Type", get: (r) => r.type }, { header: "Quantité", get: (r) => r.quantity }, { header: "Motif", get: (r) => r.reason, width: 22 }, { header: "Par", get: (r) => r.user?.name }],
  },
  historique: {
    title: "Historique", load: (p) => db.auditLog.findMany({
      where: { ...range(p, "createdAt"), ...(p.get("entity") ? { entity: p.get("entity")! } : {}), ...(p.get("action") ? { action: p.get("action")! } : {}), ...(p.get("user") ? { userName: p.get("user")! } : {}) },
      orderBy: { createdAt: "desc" }, take: 50000,
    }),
    cols: [{ header: "Date", get: (r) => dt(r.createdAt) }, { header: "Utilisateur", get: (r) => r.userName }, { header: "Action", get: (r) => r.action }, { header: "Module", get: (r) => r.entity }, { header: "ID", get: (r) => r.entityId }, { header: "Détails", get: (r) => r.details, width: 60 }],
  },
};

export async function toXlsx(title: string, cols: Col[], rows: unknown[]) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "MediCab";
  const ws = wb.addWorksheet(title.slice(0, 31));
  ws.columns = cols.map((c) => ({ header: c.header, width: c.width ?? 14 }));
  rows.forEach((r) => ws.addRow(cols.map((c) => c.get(r) ?? "")));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F7A71" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function toCsv(cols: Col[], rows: unknown[]) {
  return "﻿" + Papa.unparse({ fields: cols.map((c) => c.header), data: rows.map((r) => cols.map((c) => c.get(r) ?? "")) }, { delimiter: ";" });
}

/** Lit un fichier CSV/XLSX et renvoie des objets {entête: valeur} */
export async function parseTable(file: File): Promise<Record<string, string>[]> {
  const buf = Buffer.from(await file.arrayBuffer());
  if (/\.xlsx$/i.test(file.name)) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    const headers: string[] = [];
    ws.getRow(1).eachCell((c, i) => (headers[i] = String(c.text).trim()));
    const out: Record<string, string>[] = [];
    ws.eachRow((row, n) => {
      if (n === 1) return;
      const o: Record<string, string> = {};
      headers.forEach((h, i) => { if (h) { const c = row.getCell(i); o[h] = c.value instanceof Date ? c.value.toISOString() : String(c.text ?? "").trim(); } });
      if (Object.values(o).some((v) => v)) out.push(o);
    });
    return out;
  }
  const text = buf.toString("utf8").replace(/^﻿/, "");
  const res = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true, delimiter: "", transformHeader: (h) => h.trim() });
  return res.data;
}

/** Tables dans l'ordre de dépendance pour sauvegarde / restauration */
export const BACKUP_TABLES = [
  "settings", "user", "patient", "appointment", "consultation", "prescription", "prescriptionItem",
  "invoice", "invoiceItem", "payment", "product", "stockMovement", "reminder", "auditLog",
  "internalMessage", "cameraConfig", "doorAccessRule", "doorAccessLog", "castScreen",
] as const;

export async function fullBackup() {
  const data: Record<string, unknown[]> = {};
  for (const t of BACKUP_TABLES) data[t] = await (db as any)[t].findMany(); // eslint-disable-line @typescript-eslint/no-explicit-any
  return { app: "MediCab", version: 1, createdAt: new Date().toISOString(), data };
}
