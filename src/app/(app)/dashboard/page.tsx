import Link from "next/link";
import { CalendarDays, Users, Bell, Stethoscope, PackageX, Clock, UserCheck, FolderOpen, Search, MessageCircle, Cake, UserPlus, Armchair } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, Section, Badge, Empty } from "@/components/ui";
import { APPT_STATUS, age, cn, fmtDate, fullName } from "@/lib/utils";
import { format, startOfDay, endOfDay, addDays, differenceInMinutes } from "date-fns";
import { fr } from "date-fns/locale";
import { setAppointmentStatus } from "../agenda/actions";
import Tour from "./Tour";

/** Tableau de bord centré sur la journée : qui arrive, qui attend, qui est vu, et ce qu'il reste à organiser. */
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ refus?: string; nouveau?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const medical = can(user.role, "medical");
  const s = await getSettings();
  const now = new Date();
  const dayStart = startOfDay(now), dayEnd = endOfDay(now);
  const tomorrow = addDays(dayStart, 1);

  const [todayAppts, tomorrowAppts, remindersDue, products, recent, birthdays] = await Promise.all([
    db.appointment.findMany({ where: { start: { gte: dayStart, lte: dayEnd } }, include: { patient: true }, orderBy: { start: "asc" } }),
    db.appointment.findMany({ where: { start: { gte: tomorrow, lte: endOfDay(tomorrow) }, status: { in: ["PLANIFIE", "CONFIRME"] } }, select: { id: true, reminderSent: true } }),
    db.reminder.findMany({ where: { status: "A_FAIRE", dueDate: { lte: dayEnd } }, include: { patient: true }, orderBy: { dueDate: "asc" }, take: 5 }),
    db.product.findMany({ where: { archived: false }, select: { id: true, name: true, quantity: true, minQuantity: true } }),
    medical
      ? db.consultation.findMany({ orderBy: { date: "desc" }, take: 5, include: { patient: true } })
      : Promise.resolve([]),
    db.patient.findMany({ where: { archived: false, birthDate: { not: null } }, select: { id: true, firstName: true, lastName: true, birthDate: true } }),
  ]);

  const active = todayAppts.filter((a) => a.status !== "ANNULE");
  const byStatus = (st: string[]) => active.filter((a) => st.includes(a.status));
  const upcoming = byStatus(["PLANIFIE", "CONFIRME"]);
  const waiting = byStatus(["ARRIVE"]);
  const done = byStatus(["TERMINE"]);
  const absent = byStatus(["ABSENT"]);
  const next = waiting[0] ?? upcoming.find((a) => a.end >= now) ?? upcoming[0];
  const toRemind = tomorrowAppts.filter((a) => !a.reminderSent).length;
  const lowStock = products.filter((p) => p.quantity <= p.minQuantity);
  const todayMD = format(now, "MM-dd");
  const bdays = birthdays.filter((p) => p.birthDate && format(p.birthDate, "MM-dd") === todayMD);
  const nowIndex = active.findIndex((a) => a.start > now);

  const steps = [
    { label: "À venir", n: upcoming.length, cls: "bg-brand-500", text: "text-brand-700" },
    { label: "En salle d'attente", n: waiting.length, cls: "bg-amber-500", text: "text-amber-700" },
    { label: "Terminés", n: done.length, cls: "bg-emerald-500", text: "text-emerald-700" },
    { label: "Absents", n: absent.length, cls: "bg-slate-300", text: "text-slate-500" },
  ];
  const total = Math.max(1, active.length);

  return (
    <div className="space-y-6">
      {sp.refus && <div className="card p-4 border-rose-200 bg-rose-50 text-rose-700">Accès refusé : votre rôle ne permet pas d&apos;ouvrir cette page.</div>}
      {sp.nouveau && <div className="card p-4 border-emerald-200 bg-emerald-50 text-emerald-800">Les données de découverte ont été effacées (une sauvegarde a été faite avant). Votre cabinet est prêt : bienvenue !</div>}

      <PageHeader
        title={`Bonjour, ${user.name}`}
        subtitle={format(now, "EEEE d MMMM", { locale: fr })}
        actions={<>
          <Link href="/patients/nouveau" className="btn-secondary"><UserPlus size={17} />Nouveau patient</Link>
          <Link href="/agenda/nouveau" className="btn-primary"><CalendarDays size={17} />Nouveau rendez-vous</Link>
        </>}
      />

      <form action="/patients" className="relative">
        <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input name="q" className="input min-h-13 pl-12 text-base" placeholder="Retrouver un patient : nom, téléphone ou n° de dossier" aria-label="Rechercher un patient" />
      </form>

      <Tour />

      {/* La journée en un coup d'œil */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[1.25rem] font-semibold">Ma journée</h2>
          <p className="text-slate-500">{active.length === 0 ? "Aucun rendez-vous" : `${active.length} rendez-vous`}</p>
        </div>
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          {steps.map((st) => st.n > 0 && <div key={st.label} className={st.cls} style={{ width: `${(st.n / total) * 100}%` }} />)}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {steps.map((st) => (
            <div key={st.label}>
              <dt className="flex items-center gap-2 text-[0.9rem] text-slate-600"><span className={cn("size-2.5 rounded-full", st.cls)} />{st.label}</dt>
              <dd className={cn("mt-1 font-display text-[1.9rem] font-semibold leading-none tabular", st.n ? st.text : "text-slate-300")}>{st.n}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {/* Patient suivant */}
          {next && (
            <div className="card overflow-hidden border-brand-200">
              <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-600 font-display text-2xl font-semibold text-white">
                  {next.patient.firstName[0]}{next.patient.lastName[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.92rem] font-semibold text-brand-700">{next.status === "ARRIVE" ? "En salle d'attente" : `Patient suivant, à ${format(next.start, "HH:mm")}`}</p>
                  <Link href={`/patients/${next.patientId}`} className="mt-0.5 block truncate font-display text-[1.6rem] font-semibold leading-tight hover:text-brand-700">{fullName(next.patient)}</Link>
                  <p className="mt-1 text-slate-600">
                    {[next.reason || next.type, next.patient.birthDate ? `${age(next.patient.birthDate)} ans` : null, next.patient.insurance && next.patient.insurance !== "Aucune" ? next.patient.insurance : null].filter(Boolean).join(", ")}
                  </p>
                  {medical && next.patient.allergies && <p className="mt-2 inline-flex rounded-lg bg-rose-50 px-2.5 py-1 text-[0.9rem] font-semibold text-rose-700">Allergie : {next.patient.allergies}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-[#eef0f5] bg-[#f8f9fc] px-5 py-3.5 sm:px-6">
                {next.status !== "ARRIVE" && (
                  <form action={setAppointmentStatus.bind(null, next.id, "ARRIVE")}><button className="btn-secondary"><UserCheck size={17} />Il est arrivé</button></form>
                )}
                {medical && <Link href={`/consultations/nouvelle?patientId=${next.patientId}&appointmentId=${next.id}`} className="btn-primary"><Stethoscope size={17} />Démarrer la consultation</Link>}
                <Link href={`/patients/${next.patientId}`} className="btn-ghost"><FolderOpen size={17} />Dossier</Link>
              </div>
            </div>
          )}

          {/* Planning du jour */}
          <Section title="Planning du jour" actions={<Link href="/agenda?view=day" className="btn-ghost btn-sm">Ouvrir l&apos;agenda</Link>}>
            {active.length === 0 ? (
              <Empty icon={CalendarDays} title="Aucun rendez-vous aujourd'hui">
                <Link href="/agenda/nouveau" className="btn-primary mt-4">Prendre un rendez-vous</Link>
              </Empty>
            ) : (
              <ol>
                {active.map((a, i) => {
                  const st = APPT_STATUS[a.status];
                  const past = ["TERMINE", "ABSENT"].includes(a.status);
                  return (
                    <li key={a.id}>
                      {i === nowIndex && (
                        <div className="flex items-center gap-3 px-5 py-1" aria-label="Maintenant">
                          <span className="text-[0.8rem] font-semibold text-rose-600 tabular">{format(now, "HH:mm")}</span>
                          <span className="h-0.5 flex-1 rounded bg-rose-500" />
                        </div>
                      )}
                      <div className={cn("flex items-center gap-4 border-b border-[#eef0f5] px-5 py-3", past && "opacity-60")}>
                        <span className="w-12 shrink-0 font-display text-[1.05rem] font-semibold tabular text-encre">{format(a.start, "HH:mm")}</span>
                        <div className="min-w-0 flex-1">
                          <Link href={`/patients/${a.patientId}`} className="block truncate font-semibold hover:text-brand-700">{fullName(a.patient)}</Link>
                          <p className="truncate text-[0.88rem] text-slate-500">{a.reason || a.type}</p>
                        </div>
                        <Badge cls={st?.cls}>{st?.label}</Badge>
                        <Link href={`/agenda/${a.id}`} className="btn-ghost btn-sm hidden sm:inline-flex" aria-label={`Rendez-vous de ${fullName(a.patient)}`}>Gérer</Link>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Salle d'attente" actions={<Armchair size={18} className="text-amber-600" />}>
            {waiting.length === 0 ? <p className="px-5 py-5 text-slate-500">Personne n&apos;attend pour le moment.</p> : (
              <ul>
                {waiting.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 border-b border-[#eef0f5] px-5 py-3 last:border-0">
                    <Link href={`/patients/${a.patientId}`} className="min-w-0 flex-1 truncate font-semibold hover:text-brand-700">{fullName(a.patient)}</Link>
                    <span className="text-[0.88rem] text-slate-500 tabular">RDV {format(a.start, "HH:mm")}</span>
                    {medical && <Link href={`/consultations/nouvelle?patientId=${a.patientId}&appointmentId=${a.id}`} className="btn-primary btn-sm"><Stethoscope size={14} />Recevoir</Link>}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="À organiser">
            <ul className="divide-y divide-[#eef0f5]">
              <li>
                <Link href="/rappels" className="flex items-center gap-3 px-5 py-3.5 hover:bg-brand-50/50">
                  <span className="grid size-9 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><MessageCircle size={18} /></span>
                  <span className="flex-1">{toRemind > 0 ? <><strong>{toRemind} patient{toRemind > 1 ? "s" : ""}</strong> à rappeler pour demain</> : "Rappels de demain : tout est envoyé"}</span>
                </Link>
              </li>
              {remindersDue.map((r) => (
                <li key={r.id}>
                  <Link href="/rappels" className="flex items-center gap-3 px-5 py-3.5 hover:bg-brand-50/50">
                    <span className="grid size-9 place-items-center rounded-xl bg-amber-100 text-amber-700"><Bell size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{r.title}</span>
                      {r.patient && <span className="block truncate text-[0.88rem] text-slate-500">{fullName(r.patient)}</span>}
                    </span>
                  </Link>
                </li>
              ))}
              {lowStock.length > 0 && (
                <li>
                  <Link href="/stock" className="flex items-center gap-3 px-5 py-3.5 hover:bg-brand-50/50">
                    <span className="grid size-9 place-items-center rounded-xl bg-rose-100 text-rose-700"><PackageX size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{lowStock.length} produit{lowStock.length > 1 ? "s" : ""} à commander</span>
                      <span className="block truncate text-[0.88rem] text-slate-500">{lowStock.slice(0, 3).map((p) => p.name).join(", ")}</span>
                    </span>
                  </Link>
                </li>
              )}
              {bdays.map((p) => (
                <li key={p.id}>
                  <Link href={`/patients/${p.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-brand-50/50">
                    <span className="grid size-9 place-items-center rounded-xl bg-brand-100 text-brand-700"><Cake size={18} /></span>
                    <span className="flex-1">Anniversaire de <strong>{fullName(p)}</strong> ({age(p.birthDate)} ans)</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>

          {medical && recent.length > 0 && (
            <Section title="Derniers patients vus" actions={<Link href="/consultations" className="btn-ghost btn-sm">Tout voir</Link>}>
              <ul>
                {recent.map((c) => (
                  <li key={c.id}>
                    <Link href={`/patients/${c.patientId}`} className="flex items-center gap-3 border-b border-[#eef0f5] px-5 py-3 last:border-0 hover:bg-brand-50/50">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-[0.85rem] font-semibold text-slate-600">{c.patient.firstName[0]}{c.patient.lastName[0]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{fullName(c.patient)}</span>
                        <span className="block truncate text-[0.88rem] text-slate-500">{c.diagnosis || c.reason || "Consultation"}</span>
                      </span>
                      <span className="flex items-center gap-1 text-[0.85rem] text-slate-500"><Clock size={13} />{fmtDate(c.date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Link href="/patients" className="card flex items-center gap-3 p-5 hover:border-brand-300">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-100 text-brand-700"><Users size={19} /></span>
            <span className="flex-1 font-semibold">Tous les patients</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
