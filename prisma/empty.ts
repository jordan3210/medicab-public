// Vide toutes les données et crée un compte administrateur (à personnaliser ensuite)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
  for (const t of ["auditLog", "reminder", "payment", "invoiceItem", "invoice", "prescriptionItem", "prescription", "consultation", "appointment", "patient", "stockMovement", "product", "user", "settings"])
    await (prisma as any)[t].deleteMany(); // eslint-disable-line @typescript-eslint/no-explicit-any
  await prisma.settings.create({ data: { id: "default" } });
  await prisma.user.create({ data: { name: "Administrateur", email: "admin@cabinet.ma", role: "ADMIN", passwordHash: await bcrypt.hash("admin123", 10) } });
  console.log("✓ Base vide. Connectez-vous avec admin@cabinet.ma / admin123 puis changez le mot de passe.");
}
main().finally(() => prisma.$disconnect());
