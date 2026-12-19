import Sidebar from "@/components/Sidebar";
import NotificationPopups from "@/components/NotificationPopups";
import { requireUser } from "@/lib/auth";
import { db, getSettings } from "@/lib/db";
import { logout } from "@/app/login/actions";
import { autoBackupIfDue } from "@/lib/backups";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const settings = await getSettings();
  if (!settings.onboarded && user.role === "ADMIN") redirect("/bienvenue");
  void autoBackupIfDue();
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const isDoc = user.role === "ADMIN" || user.role === "MEDECIN";
  const [reminders, products, unreadAlerts] = await Promise.all([
    db.reminder.count({ where: { status: "A_FAIRE", dueDate: { lte: endOfToday } } }),
    db.product.findMany({ where: { archived: false }, select: { quantity: true, minQuantity: true } }),
    db.internalMessage.count({
      where: {
        targetRole: { in: isDoc ? ["MEDECIN", "TOUS"] : ["ASSISTANTE", "TOUS"] },
        readAt: null,
        NOT: { senderId: user.uid },
      },
    }),
  ]);
  const lowStock = products.filter((p) => p.quantity <= p.minQuantity).length;
  return (
    <div className="min-h-screen">
      <Sidebar user={user} cabinet={settings.cabinetName} badges={{ "/rappels": reminders, "/stock": lowStock, "/accueil": unreadAlerts }} logout={logout} />
      <main className="pb-24 lg:pb-0 lg:pl-68">
        {settings.demoMode && (
          <div className="no-print flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#faefd7] px-4 py-2.5 text-[0.92rem] text-[#694609]">
            <Sparkles size={15} /><span><strong>Mode découverte</strong> : les patients et rendez-vous sont fictifs, essayez tout librement.</span>
            {user.role === "ADMIN" && <Link href="/bienvenue/commencer" className="font-semibold underline underline-offset-2">Tout effacer et commencer pour de vrai</Link>}
          </div>
        )}
        <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-10">{children}</div>
      </main>
      <NotificationPopups userRole={user.role} />
    </div>
  );
}
