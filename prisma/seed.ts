import "./env";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createDemoData } from "../src/lib/demo";

const prisma = new PrismaClient();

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
      onboarded: true,
      demoMode: true,
    },
  });

  const hash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.create({
    data: { name: "Dr. Ghizlane", email: "admin@cabinet.ma", passwordHash: hash, role: "ADMIN" },
  });
  await prisma.user.create({
    data: { name: "Secrétariat", email: "secretariat@cabinet.ma", passwordHash: await bcrypt.hash("secret123", 10), role: "SECRETAIRE" },
  });

  await createDemoData(prisma, admin.id, console.log);

  await prisma.auditLog.create({ data: { userId: admin.id, userName: admin.name, action: "CREATION", entity: "Système", details: "Initialisation de la base avec données de démonstration" } });
  console.log("✓ Base initialisée. Connexion : admin@cabinet.ma / admin123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
