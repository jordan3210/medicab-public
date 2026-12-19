import "./env";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createDemoData } from "../src/lib/demo";

const prisma = new PrismaClient();

async function main() {
  console.log("→ Nettoyage…");
  await prisma.castScreen.deleteMany();
  await prisma.doorAccessLog.deleteMany();
  await prisma.doorAccessRule.deleteMany();
  await prisma.cameraConfig.deleteMany();
  await prisma.internalMessage.deleteMany();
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
      cabinetName: "Cabinet Dr Ghizlane Bahbah",
      doctorName: "Dr Ghizlane Bahbah",
      specialty: "Médecine générale & Soins esthétiques",
      address: "12 Avenue Mohammed V",
      city: "Casablanca",
      phone: "05 22 00 00 00",
      email: "contact@cabinet.ma",
      onboarded: true,
      demoMode: true,
      doorName: "Salle de soins esthétiques",
      doorProvider: "simulation",
      doorState: "VERROUILLEE",
    },
  });

  const hash = await bcrypt.hash("admin123", 10);
  const assistHash = await bcrypt.hash("assist123", 10);
  const admin = await prisma.user.create({
    data: { name: "Dr Ghizlane Bahbah", email: "admin@cabinet.ma", passwordHash: hash, role: "ADMIN" },
  });
  const assist1 = await prisma.user.create({
    data: { name: "Salma (Assistante Accueil)", email: "assistante1@cabinet.ma", passwordHash: assistHash, role: "SECRETAIRE" },
  });
  const assist2 = await prisma.user.create({
    data: { name: "Nadia (Assistante Soins)", email: "assistante2@cabinet.ma", passwordHash: assistHash, role: "SECRETAIRE" },
  });

  console.log("→ Caméras Dahua (8 canaux), écrans cast & droits porte…");
  const defaultCams = [
    { channel: 1, name: "Entrée principale", zone: "Entrée", streamType: "IP", presenceAlert: true },
    { channel: 2, name: "Salle d'attente 1", zone: "Salle d'attente", streamType: "COAX", presenceAlert: true },
    { channel: 3, name: "Salle d'attente 2", zone: "Salle d'attente", streamType: "COAX", presenceAlert: false },
    { channel: 4, name: "Accueil / Comptoir", zone: "Entrée", streamType: "IP", presenceAlert: false },
    { channel: 5, name: "Couloir principal", zone: "Couloir", streamType: "COAX", presenceAlert: false },
    { channel: 6, name: "Porte salle esthétique", zone: "Salle esthétique", streamType: "IP", presenceAlert: true },
    { channel: 7, name: "Accès arrière", zone: "Couloir", streamType: "COAX", presenceAlert: false },
    { channel: 8, name: "Extérieur / Palier", zone: "Entrée", streamType: "IP", presenceAlert: false },
  ];
  for (const cam of defaultCams) {
    await prisma.cameraConfig.create({ data: cam });
  }

  await prisma.castScreen.createMany({
    data: [
      { slug: "ecran-medecin-2", name: "2ᵉ écran — Bureau Dr Ghizlane", mode: "MOSAIQUE", activeChannel: 1 },
      { slug: "tv-accueil", name: "TV / Écran secondaire", mode: "CAMERA", activeChannel: 2 },
    ],
  });

  await prisma.doorAccessRule.createMany({
    data: [
      { userId: admin.id, canOpen: true, canLock: true, canUnlock: true, allowedDays: "Lun-Dim", startHour: 0, endHour: 23, notes: "Accès total administrateur" },
      { userId: assist1.id, canOpen: true, canLock: false, canUnlock: false, allowedDays: "Lun-Sam", startHour: 8, endHour: 19, notes: "Ouverture ponctuelle pour accompagnement patiente" },
      { userId: assist2.id, canOpen: true, canLock: true, canUnlock: true, allowedDays: "Lun-Sam", startHour: 8, endHour: 20, notes: "Préparation et fermeture salle de soins esthétiques" },
    ],
  });

  await prisma.doorAccessLog.create({
    data: {
      userId: admin.id,
      userName: admin.name,
      action: "VERROUILLER",
      source: "MediCab",
      room: "Salle de soins esthétiques",
      details: "État initial sécurisé",
    },
  });

  await prisma.internalMessage.create({
    data: {
      senderId: assist1.id,
      senderName: assist1.name,
      senderRole: assist1.role,
      targetRole: "MEDECIN",
      category: "NOUVEAU_PATIENT",
      priority: "NORMALE",
      title: "Système d'accueil activé",
      body: "Les notifications accueil, urgences et délégués médicaux sont prêtes pour la consultation.",
    },
  });

  await createDemoData(prisma, admin.id, console.log);

  await prisma.auditLog.create({
    data: { userId: admin.id, userName: admin.name, action: "CREATION", entity: "Système", details: "Initialisation MediCab — Dr Ghizlane Bahbah" },
  });
  console.log("✓ Base initialisée. Admin : admin@cabinet.ma / admin123 · Assistantes : assistante1@cabinet.ma & assistante2@cabinet.ma / assist123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
