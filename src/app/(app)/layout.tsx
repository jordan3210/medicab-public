import Sidebar from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";
import { db, getSettings } from "@/lib/db";
import { logout } from "@/app/login/actions";
import { autoBackupIfDue } from "@/lib/backups";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const settings = await getSettings();
  void autoBackupIfDue();
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const [reminders, products] = await Promise.all([
    db.reminder.count({ where: { status: "A_FAIRE", dueDate: { lte: endOfToday } } }),
    db.product.findMany({ where: { archived: false }, select: { quantity: true, minQuantity: true } }),
  ]);
  const lowStock = products.filter((p) => p.quantity <= p.minQuantity).length;
  return (
    <div className="min-h-screen">
      <Sidebar user={user} cabinet={settings.cabinetName} badges={{ "/rappels": reminders, "/stock": lowStock }} logout={logout} />
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
