import Link from "next/link";
import { CalendarDays, Users, Wallet, AlertTriangle, Bell, Stethoscope, Clock, PackageX } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, StatCard, Section, Badge, Empty } from "@/components/ui";
import { RevenueChart, VisitsChart, DonutChart } from "@/components/Charts";
import { APPT_STATUS, fmtDate, fmtMoney, fullName } from "@/lib/utils";
import { format, startOfMonth, subMonths, startOfDay, endOfDay, subDays, addDays } from "date-fns";
import { fr } from "date-fns/locale";
import Tour from "./Tour";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ refus?: string; nouveau?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const s = await getSettings();
  const now = new Date();
  const dayStart = startOfDay(now), dayEnd = endOfDay(now);
  const monthStart = startOfMonth(now);
  const yearAgo = startOfMonth(subMonths(now, 11));

  const [todayAppts, patientCount, newPatients, monthInvoices, unpaid, products, remindersDue, invoices12, consult30, byInsurance, consultMonth] = await Promise.all([
    db.appointment.findMany({ where: { start: { gte: dayStart, lte: dayEnd } }, include: { patient: true }, orderBy: { start: "asc" } }),
    db.patient.count({ where: { archived: false } }),
    db.patient.count({ where: { createdAt: { gte: monthStart } } }),
    db.invoice.aggregate({ where: { date: { gte: monthStart }, status: { not: "ANNULEE" } }, _sum: { total: true, paid: true } }),
    db.invoice.findMany({ where: { status: { in: ["IMPAYEE", "PARTIELLE"] } }, select: { total: true, paid: true } }),
    db.product.findMany({ where: { archived: false } }),
    db.reminder.findMany({ where: { status: "A_FAIRE", dueDate: { lte: dayEnd } }, include: { patient: true }, orderBy: { dueDate: "asc" }, take: 6 }),
    db.invoice.findMany({ where: { date: { gte: yearAgo }, status: { not: "ANNULEE" } }, select: { date: true, total: true, paid: true } }),
    db.consultation.findMany({ where: { date: { gte: startOfDay(subDays(now, 29)) } }, select: { date: true } }),
    db.patient.groupBy({ by: ["insurance"], _count: true, where: { archived: false } }),
    db.consultation.count({ where: { date: { gte: monthStart } } }),
  ]);

  const unpaidTotal = unpaid.reduce((a, i) => a + (i.total - i.paid), 0);
  const lowStock = products.filter((p) => p.quantity <= p.minQuantity);
  const expiring = products.filter((p) => p.expiryDate && p.expiryDate <= addDays(now, 60));

  const months = Array.from({ length: 12 }, (_, i) => subMonths(now, 11 - i));
  const revenue = months.map((m) => {
    const key = format(m, "yyyy-MM");
    const rows = invoices12.filter((i) => format(i.date, "yyyy-MM") === key);
    return { month: format(m, "MMM", { locale: fr }), revenue: rows.reduce((a, r) => a + r.total, 0), paid: rows.reduce((a, r) => a + r.paid, 0) };
  });
  const visits = Array.from({ length: 30 }, (_, i) => {
    const d = subDays(now, 29 - i);
    const k = format(d, "yyyy-MM-dd");
    return { label: format(d, "dd/MM"), value: consult30.filter((c) => format(c.date, "yyyy-MM-dd") === k).length };
  });
  const insurance = byInsurance.map((g) => ({ name: g.insurance, value: g._count }));
  const waiting = todayAppts.filter((a) => a.status === "ARRIVE").length;

  return (
    <div className="space-y-6">
      {sp.refus && <div className="card p-4 border-rose-200 bg-rose-50 text-rose-700 text-sm">Accès refusé : votre rôle ne permet pas d&apos;ouvrir cette page.</div>}
      {sp.nouveau && <div className="card p-4 border-emerald-200 bg-emerald-50 text-emerald-800 text-sm">Les données de découverte ont été effacées (une sauvegarde a été faite avant). Votre cabinet est prêt : bienvenue !</div>}
      <PageHeader
        title={`Bonjour, ${user.name}`}
        subtitle={format(now, "EEEE d MMMM yyyy", { locale: fr })}
        actions={<>
          <Link href="/agenda/nouveau" className="btn-secondary"><CalendarDays size={16} />Nouveau RDV</Link>
          <Link href="/patients/nouveau" className="btn-primary"><Users size={16} />Nouveau patient</Link>
        </>}
      />

      <Tour />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="RDV aujourd'hui" value={todayAppts.length} hint={`${waiting} en salle d'attente`} icon={CalendarDays} href="/agenda" />
        <StatCard label="Patients actifs" value={patientCount} hint={`+${newPatients} ce mois`} icon={Users} tone="sky" href="/patients" />
        <StatCard label="Encaissé ce mois" value={fmtMoney(monthInvoices._sum.paid ?? 0, s.currency)} hint={`${consultMonth} consultations`} icon={Wallet} tone="violet" href="/facturation" />
        <StatCard label="Impayés" value={fmtMoney(unpaidTotal, s.currency)} hint={`${unpaid.length} factures`} icon={AlertTriangle} tone="rose" href="/facturation?statut=IMPAYEE" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Section title="Agenda du jour" className="lg:col-span-2" actions={<Link href="/agenda" className="btn-ghost btn-sm">Voir l&apos;agenda</Link>}>
          {todayAppts.length === 0 ? <Empty icon={CalendarDays} title="Aucun rendez-vous aujourd'hui" /> : (
            <ul className="divide-y divide-slate-100">
              {todayAppts.map((a) => (
                <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="w-14 text-sm font-semibold text-brand-700 flex items-center gap-1"><Clock size={13} />{format(a.start, "HH:mm")}</div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/patients/${a.patientId}`} className="font-medium hover:text-brand-700">{fullName(a.patient)}</Link>
                    <p className="text-xs text-slate-500 truncate">{a.type}{a.reason ? ` · ${a.reason}` : ""}</p>
                  </div>
                  <Badge cls={APPT_STATUS[a.status]?.cls}>{APPT_STATUS[a.status]?.label}</Badge>
                  {["ADMIN", "MEDECIN"].includes(user.role) && !["TERMINE", "ANNULE", "ABSENT"].includes(a.status) && (
                    <Link href={`/consultations/nouvelle?patientId=${a.patientId}&appointmentId=${a.id}`} className="btn-secondary btn-sm hidden sm:inline-flex"><Stethoscope size={14} />Consulter</Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="space-y-6">
          <Section title="Rappels du jour" actions={<Link href="/rappels" className="btn-ghost btn-sm">Tout voir</Link>}>
            {remindersDue.length === 0 ? <p className="px-5 py-6 text-sm text-slate-500">Rien à faire pour l&apos;instant ✓</p> : (
              <ul className="divide-y divide-slate-100">
                {remindersDue.map((r) => (
                  <li key={r.id} className="px-5 py-3 flex gap-3 items-start">
                    <Bell size={15} className="mt-0.5 text-amber-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{r.title}</p>
                      <p className="text-xs text-slate-500">{fmtDate(r.dueDate)}{r.patient ? ` · ${fullName(r.patient)}` : ""}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Alertes stock" actions={<Link href="/stock" className="btn-ghost btn-sm">Stock</Link>}>
            {lowStock.length + expiring.length === 0 ? <p className="px-5 py-6 text-sm text-slate-500">Stock en ordre ✓</p> : (
              <ul className="divide-y divide-slate-100">
                {lowStock.map((p) => (
                  <li key={"l" + p.id} className="px-5 py-2.5 flex items-center gap-3 text-sm">
                    <PackageX size={15} className="text-rose-600" /><span className="flex-1 truncate">{p.name}</span>
                    <Badge cls="bg-rose-100 text-rose-700">{p.quantity} / min {p.minQuantity}</Badge>
                  </li>
                ))}
                {expiring.map((p) => (
                  <li key={"e" + p.id} className="px-5 py-2.5 flex items-center gap-3 text-sm">
                    <Clock size={15} className="text-amber-600" /><span className="flex-1 truncate">{p.name}</span>
                    <Badge cls="bg-amber-100 text-amber-800">exp. {fmtDate(p.expiryDate)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Section title="Chiffre d'affaires — 12 mois" className="lg:col-span-2"><div className="p-4"><RevenueChart data={revenue} currency={s.currency} /></div></Section>
        <Section title="Patients par couverture"><div className="p-4"><DonutChart data={insurance} /></div></Section>
      </div>
      <Section title="Consultations — 30 derniers jours"><div className="p-4"><VisitsChart data={visits} /></div></Section>
    </div>
  );
}
