// Cabinet fictif : utilisé par « npm run db:seed » et par l'écran d'accueil (« Découvrir avec un cabinet fictif »).
// Pas d'import "server-only" : ce module est aussi chargé par tsx (prisma/seed.ts).
import type { PrismaClient } from "@prisma/client";

const firstNamesF = ["Fatima", "Khadija", "Salma", "Imane", "Nadia", "Meryem", "Houda", "Sara", "Zineb", "Asmae"];
const firstNamesM = ["Mohamed", "Youssef", "Omar", "Hamza", "Karim", "Rachid", "Amine", "Mehdi", "Said", "Anas"];
const lastNames = ["Alaoui", "Benani", "El Idrissi", "Tazi", "Berrada", "Chraibi", "Fassi", "Lahlou", "Bennis", "Ziani", "Amrani", "Kettani"];
const insurances = ["CNSS", "CNOPS", "AMO", "Privée", "Aucune"];
const reasons = ["Fièvre", "Toux persistante", "Douleurs abdominales", "Contrôle tension", "Céphalées", "Suivi diabète", "Certificat médical", "Lombalgie", "Angine", "Bilan annuel"];
const diagnoses = ["Rhinopharyngite", "Bronchite aiguë", "Gastro-entérite", "HTA équilibrée", "Migraine", "Diabète type 2 équilibré", "Apte", "Lombalgie commune", "Angine érythémateuse", "Bilan normal"];
const meds = [
  { medication: "Paracétamol 1g", dosage: "1 comprimé", frequency: "3 fois/jour", duration: "5 jours" },
  { medication: "Amoxicilline 1g", dosage: "1 comprimé", frequency: "2 fois/jour", duration: "7 jours" },
  { medication: "Ibuprofène 400mg", dosage: "1 comprimé", frequency: "3 fois/jour", duration: "3 jours", instructions: "Pendant les repas" },
  { medication: "Oméprazole 20mg", dosage: "1 gélule", frequency: "1 fois/jour", duration: "14 jours", instructions: "Le matin à jeun" },
  { medication: "Metformine 850mg", dosage: "1 comprimé", frequency: "2 fois/jour", duration: "3 mois" },
];

function rand<T>(a: T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}
function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function at(d: Date, h: number, m = 0) {
  const x = new Date(d);
  x.setHours(h, m, 0, 0);
  return x;
}


/** Identifiant unique (les modèles acceptent un id fourni : on peut ainsi tout créer par lots) */
const uid = () => crypto.randomUUID();

/** Crée 40 patients, 6 mois d'historique, 2 semaines d'agenda, du stock et des rappels.
 *  Tout est préparé en mémoire puis écrit en une douzaine de requêtes groupées (createMany) :
 *  indispensable en ligne, où chaque aller-retour vers la base coûte du temps. */
export async function createDemoData(prisma: PrismaClient, userId: string, log: (m: string) => void = () => {}) {
  const today = new Date();
  log("→ Préparation du cabinet fictif…");
  const patients = Array.from({ length: 40 }, (_, i) => {
    const gender = i % 2 === 0 ? "F" : "M";
    return {
      id: uid(),
      fileNumber: `P${String(i + 1).padStart(5, "0")}`,
      firstName: gender === "F" ? rand(firstNamesF) : rand(firstNamesM),
      lastName: rand(lastNames),
      gender,
      birthDate: new Date(1950 + Math.floor(Math.random() * 65), Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 27)),
      phone: `06${Math.floor(10000000 + Math.random() * 89999999)}`,
      city: rand(["Casablanca", "Rabat", "Mohammedia", "Marrakech"]),
      insurance: rand(insurances),
      bloodGroup: rand(["A+", "A-", "B+", "O+", "O-", "AB+"]),
      allergies: Math.random() < 0.2 ? rand(["Pénicilline", "Aspirine", "Arachides", "Pollen"]) : null,
      chronicDiseases: Math.random() < 0.25 ? rand(["HTA", "Diabète type 2", "Asthme", "Hypothyroïdie"]) : null,
      createdAt: addDays(today, -Math.floor(Math.random() * 300)),
    };
  });

  type Row = Record<string, unknown>;
  const appointments: Row[] = [], consultations: Row[] = [], prescriptions: Row[] = [], prescriptionItems: Row[] = [];
  const invoices: Row[] = [], invoiceItems: Row[] = [], payments: Row[] = [];

  // Historique : 6 mois de consultations, ordonnances et factures
  let invoiceSeq = 1;
  for (let d = 180; d >= 1; d--) {
    const day = addDays(today, -d);
    if (day.getDay() === 0) continue; // dimanche
    const n = Math.floor(Math.random() * 5);
    for (let k = 0; k < n; k++) {
      const p = rand(patients);
      const start = at(day, 9 + k * 2, rand([0, 20, 40]));
      const idx = Math.floor(Math.random() * reasons.length);
      const status = Math.random() < 0.08 ? "ABSENT" : "TERMINE";
      const apptId = uid();
      appointments.push({ id: apptId, patientId: p.id, start, end: new Date(start.getTime() + 20 * 60000), status, reason: reasons[idx] });
      if (status === "ABSENT") continue;
      const fee = rand([200, 250, 250, 300]);
      const consultationId = uid();
      consultations.push({
        id: consultationId, patientId: p.id, appointmentId: apptId, date: start, reason: reasons[idx], diagnosis: diagnoses[idx],
        weight: 55 + Math.round(Math.random() * 40), height: 155 + Math.round(Math.random() * 30),
        temperature: 36.5 + Math.round(Math.random() * 20) / 10, bpSystolic: 110 + Math.floor(Math.random() * 40),
        bpDiastolic: 65 + Math.floor(Math.random() * 25), pulse: 60 + Math.floor(Math.random() * 30), fee, createdById: userId,
      });
      if (Math.random() < 0.7) {
        const prescriptionId = uid();
        prescriptions.push({ id: prescriptionId, patientId: p.id, consultationId, date: start });
        for (const m of [rand(meds), rand(meds)].filter((v, i, a) => a.indexOf(v) === i)) prescriptionItems.push({ id: uid(), prescriptionId, ...m });
      }
      const paid = Math.random() < 0.9 ? fee : 0;
      const invoiceId = uid();
      invoices.push({
        id: invoiceId, number: `F${start.getFullYear()}-${String(invoiceSeq++).padStart(5, "0")}`, patientId: p.id, consultationId,
        date: start, total: fee, paid, status: paid >= fee ? "PAYEE" : "IMPAYEE",
      });
      invoiceItems.push({ id: uid(), invoiceId, description: "Consultation", quantity: 1, unitPrice: fee });
      if (paid) payments.push({ id: uid(), invoiceId, amount: paid, method: rand(["Espèces", "Espèces", "Carte", "Chèque"]), date: start });
    }
  }

  // Agenda des deux prochaines semaines
  for (let d = 0; d <= 14; d++) {
    const day = addDays(today, d);
    if (day.getDay() === 0) continue;
    const n = 2 + Math.floor(Math.random() * 5);
    for (let k = 0; k < n; k++) {
      const start = at(day, 9 + k, rand([0, 20, 40]));
      appointments.push({
        id: uid(), patientId: rand(patients).id, start, end: new Date(start.getTime() + 20 * 60000),
        status: d === 0 ? rand(["CONFIRME", "ARRIVE", "PLANIFIE"]) : rand(["PLANIFIE", "CONFIRME"]),
        reason: rand(reasons), type: rand(["Consultation", "Consultation", "Contrôle", "Acte"]),
      });
    }
  }

  const products = [
    { name: "Gants d'examen (boîte 100)", category: "Consommable", unit: "boîte", quantity: 12, minQuantity: 5, unitCost: 45, supplier: "MedSupply" },
    { name: "Seringues 5ml", category: "Consommable", unit: "unité", quantity: 180, minQuantity: 100, unitCost: 1.2, supplier: "MedSupply" },
    { name: "Compresses stériles", category: "Consommable", unit: "paquet", quantity: 3, minQuantity: 10, unitCost: 15, supplier: "PharmaPlus" },
    { name: "Alcool 70° (1L)", category: "Consommable", unit: "flacon", quantity: 6, minQuantity: 3, unitCost: 25 },
    { name: "Vaccin antigrippal", category: "Vaccin", unit: "dose", quantity: 8, minQuantity: 10, unitCost: 90, expiryDate: addDays(today, 25), lotNumber: "VG2026-11" },
    { name: "Paracétamol injectable", category: "Médicament", unit: "ampoule", quantity: 20, minQuantity: 10, unitCost: 12, expiryDate: addDays(today, 200) },
    { name: "Bandelettes glycémie", category: "Consommable", unit: "boîte", quantity: 4, minQuantity: 2, unitCost: 120, expiryDate: addDays(today, 60) },
    { name: "Abaisse-langue", category: "Consommable", unit: "boîte", quantity: 2, minQuantity: 3, unitCost: 30 },
    { name: "Tensiomètre", category: "Matériel", unit: "unité", quantity: 2, minQuantity: 1, unitCost: 650 },
    { name: "Papier ECG", category: "Consommable", unit: "rouleau", quantity: 10, minQuantity: 4, unitCost: 35 },
  ].map((pr) => ({ id: uid(), ...pr }));
  const stockMovements = products.map((pr) => ({ id: uid(), productId: pr.id, type: "ENTREE", quantity: pr.quantity, reason: "Stock initial", userId, date: addDays(today, -30) }));

  log("→ Enregistrement…");
  // Ordre des dépendances ; createMany sans transaction interactive (compatible SQLite et PostgreSQL)
  /* eslint-disable @typescript-eslint/no-explicit-any */
  await prisma.patient.createMany({ data: patients });
  await prisma.appointment.createMany({ data: appointments as any });
  await prisma.consultation.createMany({ data: consultations as any });
  await prisma.prescription.createMany({ data: prescriptions as any });
  await prisma.prescriptionItem.createMany({ data: prescriptionItems as any });
  await prisma.invoice.createMany({ data: invoices as any });
  await prisma.invoiceItem.createMany({ data: invoiceItems as any });
  await prisma.payment.createMany({ data: payments as any });
  await prisma.product.createMany({ data: products });
  await prisma.stockMovement.createMany({ data: stockMovements });
  await prisma.reminder.createMany({
    data: [
      { title: "Commander compresses stériles", dueDate: today, channel: "INTERNE" },
      { title: "Rappeler résultats analyses", patientId: patients[0].id, dueDate: addDays(today, 1), channel: "APPEL" },
      { title: "Campagne vaccination grippe", dueDate: addDays(today, 3), channel: "INTERNE" },
    ],
  });
}

/** Efface toutes les données du cabinet (patients, agenda, consultations, factures, stock, rappels). Garde utilisateurs, paramètres et historique. */
export async function wipeClinicData(prisma: PrismaClient) {
  await prisma.$transaction([
    prisma.reminder.deleteMany(), prisma.payment.deleteMany(), prisma.invoiceItem.deleteMany(), prisma.invoice.deleteMany(),
    prisma.prescriptionItem.deleteMany(), prisma.prescription.deleteMany(), prisma.consultation.deleteMany(),
    prisma.appointment.deleteMany(), prisma.patient.deleteMany(), prisma.stockMovement.deleteMany(), prisma.product.deleteMany(),
  ]);
}
