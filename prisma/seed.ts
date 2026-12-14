import "./env";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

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

async function main() {
  console.log("→ Nettoyage…");
  await prisma.auditLog.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.prescriptionItem.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
  await prisma.settings.deleteMany();

  console.log("→ Paramètres et utilisateurs…");
  await prisma.settings.create({
    data: {
      id: "default",
      cabinetName: "Cabinet Médical Ghiz",
      doctorName: "Dr. Ghizlane",
      specialty: "Médecine générale",
      address: "12 Avenue Mohammed V",
      city: "Casablanca",
      phone: "05 22 00 00 00",
      email: "contact@cabinet.ma",
    },
  });

  const hash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: { name: "Dr. Ghizlane", email: "admin@cabinet.ma", passwordHash: hash, role: "ADMIN" },
  });
  await prisma.user.create({
    data: { name: "Secrétariat", email: "secretariat@cabinet.ma", passwordHash: await bcrypt.hash("secret123", 10), role: "SECRETAIRE" },
  });

  console.log("→ Patients…");
  const patients = [];
  for (let i = 0; i < 40; i++) {
    const gender = i % 2 === 0 ? "F" : "M";
    const p = await prisma.patient.create({
      data: {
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
        createdAt: addDays(new Date(), -Math.floor(Math.random() * 300)),
      },
    });
    patients.push(p);
  }

  console.log("→ Consultations, ordonnances, factures (historique)…");
  const today = new Date();
  let invoiceSeq = 1;
  for (let d = 180; d >= 1; d--) {
    const day = addDays(today, -d);
    if (day.getDay() === 0) continue; // dimanche
    const n = Math.floor(Math.random() * 5);
    for (let k = 0; k < n; k++) {
      const p = rand(patients);
      const start = at(day, 9 + k * 2, rand([0, 20, 40]));
      const idx = Math.floor(Math.random() * reasons.length);
      const appt = await prisma.appointment.create({
        data: { patientId: p.id, start, end: new Date(start.getTime() + 20 * 60000), status: Math.random() < 0.08 ? "ABSENT" : "TERMINE", reason: reasons[idx] },
      });
      if (appt.status === "ABSENT") continue;
      const fee = rand([200, 250, 250, 300]);
      const c = await prisma.consultation.create({
        data: {
          patientId: p.id,
          appointmentId: appt.id,
          date: start,
          reason: reasons[idx],
          diagnosis: diagnoses[idx],
          weight: 55 + Math.round(Math.random() * 40),
          height: 155 + Math.round(Math.random() * 30),
          temperature: 36.5 + Math.round(Math.random() * 20) / 10,
          bpSystolic: 110 + Math.floor(Math.random() * 40),
          bpDiastolic: 65 + Math.floor(Math.random() * 25),
          pulse: 60 + Math.floor(Math.random() * 30),
          fee,
          createdById: admin.id,
        },
      });
      if (Math.random() < 0.7) {
        await prisma.prescription.create({
          data: { patientId: p.id, consultationId: c.id, date: start, items: { create: [rand(meds), rand(meds)].filter((v, i, a) => a.indexOf(v) === i) } },
        });
      }
      const paid = Math.random() < 0.9 ? fee : 0;
      await prisma.invoice.create({
        data: {
          number: `F${start.getFullYear()}-${String(invoiceSeq++).padStart(5, "0")}`,
          patientId: p.id,
          consultationId: c.id,
          date: start,
          total: fee,
          paid,
          status: paid >= fee ? "PAYEE" : "IMPAYEE",
          items: { create: [{ description: "Consultation", quantity: 1, unitPrice: fee }] },
          payments: paid ? { create: [{ amount: paid, method: rand(["Espèces", "Espèces", "Carte", "Chèque"]), date: start }] } : undefined,
        },
      });
    }
  }

  console.log("→ Rendez-vous à venir…");
  for (let d = 0; d <= 14; d++) {
    const day = addDays(today, d);
    if (day.getDay() === 0) continue;
    const n = 2 + Math.floor(Math.random() * 5);
    for (let k = 0; k < n; k++) {
      const p = rand(patients);
      const start = at(day, 9 + k, rand([0, 20, 40]));
      await prisma.appointment.create({
        data: {
          patientId: p.id,
          start,
          end: new Date(start.getTime() + 20 * 60000),
          status: d === 0 ? rand(["CONFIRME", "ARRIVE", "PLANIFIE"]) : rand(["PLANIFIE", "CONFIRME"]),
          reason: rand(reasons),
          type: rand(["Consultation", "Consultation", "Contrôle", "Acte"]),
        },
      });
    }
  }

  console.log("→ Stock…");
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
  ];
  for (const pr of products) {
    const prod = await prisma.product.create({ data: pr });
    await prisma.stockMovement.create({ data: { productId: prod.id, type: "ENTREE", quantity: pr.quantity, reason: "Stock initial", userId: admin.id, date: addDays(today, -30) } });
  }

  console.log("→ Rappels…");
  await prisma.reminder.createMany({
    data: [
      { title: "Commander compresses stériles", dueDate: today, channel: "INTERNE" },
      { title: "Rappeler résultats analyses", patientId: patients[0].id, dueDate: addDays(today, 1), channel: "APPEL" },
      { title: "Campagne vaccination grippe", dueDate: addDays(today, 3), channel: "INTERNE" },
    ],
  });

  await prisma.auditLog.create({ data: { userId: admin.id, userName: admin.name, action: "CREATION", entity: "Système", details: "Initialisation de la base avec données de démonstration" } });
  console.log("✓ Base initialisée. Connexion : admin@cabinet.ma / admin123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
