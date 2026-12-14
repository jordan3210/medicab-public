// Prépare une base VIDE pour le vrai cabinet (sans données de démonstration).
// Variables optionnelles : ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, CABINET_NAME, DOCTOR_NAME, SPECIALTY, CITY, PHONE, ADDRESS
// Sécurité : refuse de vider une base qui contient des patients ou des utilisateurs, sauf avec FORCE=1 (code de sortie 2).
import "./env";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
const env = (k: string, d = "") => (process.env[k] ?? "").trim() || d;

async function main() {
  const patients = await prisma.patient.count();
  const users = await prisma.user.count();
  if ((patients > 0 || users > 0) && process.env.FORCE !== "1") {
    console.error(`✗ La base contient déjà des données (${patients} patient(s), ${users} utilisateur(s)). Rien n'a été effacé.`);
    console.error("  Pour tout effacer quand même : définir FORCE=1 (une sauvegarde est conseillée avant).");
    process.exit(2);
  }
  for (const t of ["auditLog", "reminder", "payment", "invoiceItem", "invoice", "prescriptionItem", "prescription", "consultation", "appointment", "patient", "stockMovement", "product", "user", "settings"])
    await (prisma as any)[t].deleteMany(); // eslint-disable-line @typescript-eslint/no-explicit-any
  await prisma.settings.create({
    data: {
      id: "default", cabinetName: env("CABINET_NAME", "Cabinet Médical"), doctorName: env("DOCTOR_NAME", "Dr."),
      specialty: env("SPECIALTY", "Médecine générale"), city: env("CITY"), phone: env("PHONE"), address: env("ADDRESS"),
    },
  });
  const email = env("ADMIN_EMAIL", "admin@cabinet.ma").toLowerCase();
  const password = env("ADMIN_PASSWORD", "admin123");
  const admin = await prisma.user.create({ data: { name: env("ADMIN_NAME", env("DOCTOR_NAME", "Administrateur")), email, role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) } });
  await prisma.auditLog.create({ data: { userId: admin.id, userName: admin.name, action: "CREATION", entity: "Système", details: "Installation : base vide créée" } });
  console.log(`✓ Base prête. Compte administrateur : ${email}${process.env.ADMIN_PASSWORD ? "" : " / admin123 (à changer !)"}`);
}
main().finally(() => prisma.$disconnect());
