"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { parseTable, BACKUP_TABLES } from "@/lib/exporter";
import { writeBackup, readBackup } from "@/lib/backups";
import { nextFileNumber } from "../patients/actions";

type Result = { ok?: string; error?: string; details?: string[] } | null;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const PATIENT_MAP: Record<string, string> = {
  ndossier: "fileNumber", numerodossier: "fileNumber", dossier: "fileNumber", filenumber: "fileNumber",
  nom: "lastName", lastname: "lastName", prenom: "firstName", firstname: "firstName", sexe: "gender", genre: "gender", gender: "gender",
  datedenaissance: "birthDate", naissance: "birthDate", birthdate: "birthDate", cin: "cin", telephone: "phone", tel: "phone", phone: "phone", gsm: "phone",
  email: "email", mail: "email", adresse: "address", address: "address", ville: "city", city: "city", profession: "profession",
  couverture: "insurance", mutuelle: "insurance", assurance: "insurance", insurance: "insurance", nimmatriculation: "insuranceNumber", immatriculation: "insuranceNumber",
  groupesanguin: "bloodGroup", allergies: "allergies", maladieschroniques: "chronicDiseases", antecedentsmedicaux: "medicalHistory",
  antecedentschirurgicaux: "surgicalHistory", antecedentsfamiliaux: "familyHistory", traitementencours: "currentTreatment", notes: "notes",
};
const PRODUCT_MAP: Record<string, string> = {
  designation: "name", produit: "name", nom: "name", name: "name", reference: "sku", ref: "sku", sku: "sku", categorie: "category", category: "category",
  unite: "unit", unit: "unit", quantite: "quantity", qte: "quantity", quantity: "quantity", seuil: "minQuantity", seuilalerte: "minQuantity",
  coutunitaire: "unitCost", prix: "unitCost", cout: "unitCost", fournisseur: "supplier", supplier: "supplier", emplacement: "location",
  peremption: "expiryDate", dateperemption: "expiryDate", nlot: "lotNumber", lot: "lotNumber", notes: "notes",
};

function mapRow(row: Record<string, string>, map: Record<string, string>) {
  const o: Record<string, string> = {};
  for (const [k, v] of Object.entries(row)) { const f = map[norm(k)]; if (f && v != null && String(v).trim() !== "") o[f] = String(v).trim(); }
  return o;
}
function parseDate(s?: string) {
  if (!s) return null;
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/); // JJ/MM/AAAA
  const d = m ? new Date(+m[3], +m[2] - 1, +m[1]) : new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
const toNum = (s?: string) => (s ? Number(s.replace(/\s/g, "").replace(",", ".")) || 0 : undefined);

export async function importData(_: Result, fd: FormData): Promise<Result> {
  await requireUser("data");
  const entity = String(fd.get("entity"));
  const file = fd.get("file") as File | null;
  if (!file || !file.size) return { error: "Choisissez un fichier CSV ou Excel (.xlsx)" };
  let rows: Record<string, string>[];
  try { rows = await parseTable(file); } catch (e) { return { error: "Fichier illisible : " + (e as Error).message }; }
  if (!rows.length) return { error: "Aucune ligne trouvée dans le fichier" };
  await writeBackup("avant-import");
  let created = 0, updated = 0;
  const errors: string[] = [];

  if (entity === "patients") {
    for (const [i, raw] of rows.entries()) {
      const r = mapRow(raw, PATIENT_MAP);
      if (!r.lastName) { errors.push(`Ligne ${i + 2} : nom manquant`); continue; }
      const g = (r.gender ?? "").toUpperCase();
      const data = {
        lastName: r.lastName, firstName: r.firstName ?? "", gender: g.startsWith("M") || g.startsWith("H") ? "M" : "F", birthDate: parseDate(r.birthDate),
        cin: r.cin ?? null, phone: r.phone ?? null, email: r.email ?? null, address: r.address ?? null, city: r.city ?? null, profession: r.profession ?? null,
        insurance: r.insurance ?? "Aucune", insuranceNumber: r.insuranceNumber ?? null, bloodGroup: r.bloodGroup ?? null, allergies: r.allergies ?? null,
        chronicDiseases: r.chronicDiseases ?? null, medicalHistory: r.medicalHistory ?? null, surgicalHistory: r.surgicalHistory ?? null,
        familyHistory: r.familyHistory ?? null, currentTreatment: r.currentTreatment ?? null, notes: r.notes ?? null,
      };
      try {
        const existing = r.fileNumber
          ? await db.patient.findUnique({ where: { fileNumber: r.fileNumber } })
          : await db.patient.findFirst({ where: { lastName: data.lastName, firstName: data.firstName, ...(data.phone ? { phone: data.phone } : {}) } });
        if (existing) { await db.patient.update({ where: { id: existing.id }, data }); updated++; }
        else { await db.patient.create({ data: { ...data, fileNumber: r.fileNumber ?? (await nextFileNumber()) } }); created++; }
      } catch (e) { errors.push(`Ligne ${i + 2} : ${(e as Error).message.split("\n").pop()}`); }
    }
  } else if (entity === "stock") {
    for (const [i, raw] of rows.entries()) {
      const r = mapRow(raw, PRODUCT_MAP);
      if (!r.name) { errors.push(`Ligne ${i + 2} : désignation manquante`); continue; }
      const data = {
        name: r.name, sku: r.sku ?? null, category: r.category ?? "Consommable", unit: r.unit ?? "unité", minQuantity: toNum(r.minQuantity) ?? 0,
        unitCost: toNum(r.unitCost) ?? 0, supplier: r.supplier ?? null, location: r.location ?? null, expiryDate: parseDate(r.expiryDate), lotNumber: r.lotNumber ?? null, notes: r.notes ?? null,
      };
      const qty = toNum(r.quantity);
      try {
        const existing = r.sku ? await db.product.findUnique({ where: { sku: r.sku } }) : await db.product.findFirst({ where: { name: r.name } });
        if (existing) {
          await db.product.update({ where: { id: existing.id }, data: { ...data, ...(qty != null ? { quantity: qty } : {}) } });
          if (qty != null && qty !== existing.quantity) await db.stockMovement.create({ data: { productId: existing.id, type: "AJUSTEMENT", quantity: qty - existing.quantity, reason: "Import fichier" } });
          updated++;
        } else {
          const p = await db.product.create({ data: { ...data, quantity: qty ?? 0 } });
          if (qty) await db.stockMovement.create({ data: { productId: p.id, type: "ENTREE", quantity: qty, reason: "Import fichier" } });
          created++;
        }
      } catch (e) { errors.push(`Ligne ${i + 2} : ${(e as Error).message.split("\n").pop()}`); }
    }
  } else return { error: "Type d'import inconnu" };

  await audit("IMPORT", entity === "patients" ? "Patient" : "Produit", null, `${file.name} : ${created} créés, ${updated} mis à jour, ${errors.length} erreurs`);
  revalidatePath("/", "layout");
  return { ok: `${created} créé(s), ${updated} mis à jour${errors.length ? `, ${errors.length} ligne(s) ignorée(s)` : ""}. Une sauvegarde a été faite avant l'import.`, details: errors.slice(0, 20) };
}

async function restoreFrom(json: string) {
  const b = JSON.parse(json);
  if (b?.app !== "MediCab" || !b.data) throw new Error("Ce fichier n'est pas une sauvegarde MediCab");
  await writeBackup("avant-restauration");
  const anyDb = db as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  await db.$transaction(async (tx) => {
    const t = tx as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    for (const name of [...BACKUP_TABLES].reverse()) await t[name].deleteMany();
    for (const name of BACKUP_TABLES) {
      const rows = b.data[name] ?? [];
      for (let i = 0; i < rows.length; i += 500) await t[name].createMany({ data: rows.slice(i, i + 500) });
    }
  }, { timeout: 120000 });
  void anyDb;
}

export async function restoreBackup(_: Result, fd: FormData): Promise<Result> {
  await requireUser("admin");
  const file = fd.get("file") as File | null;
  const serverFile = fd.get("serverFile") as string | null;
  if (String(fd.get("confirm") ?? "") !== "RESTAURER") return { error: "Tapez RESTAURER pour confirmer" };
  try {
    let json: string;
    if (serverFile) {
      const found = await readBackup(serverFile);
      if (!found) return { error: "Sauvegarde introuvable" };
      json = found;
    }
    else if (file && file.size) json = await file.text();
    else return { error: "Choisissez un fichier de sauvegarde" };
    await restoreFrom(json);
  } catch (e) { return { error: "Échec de la restauration : " + (e as Error).message }; }
  await audit("RESTAURATION", "Système", null, serverFile ?? (file as File).name);
  revalidatePath("/", "layout");
  return { ok: "Restauration terminée. Une sauvegarde de l'état précédent a été conservée." };
}

export async function backupNow() {
  await requireUser("admin");
  const name = await writeBackup("manuelle");
  await audit("SAUVEGARDE", "Système", null, `Sauvegarde serveur ${name}`);
  revalidatePath("/donnees");
}
