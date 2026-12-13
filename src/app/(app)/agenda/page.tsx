import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, CalendarDays } from "lucide-react";
import { addDays, startOfWeek, format, isSameDay, startOfDay, endOfDay, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Badge, Empty } from "@/components/ui";
import { APPT_STATUS, cn, fullName } from "@/lib/utils";

const COLORS: Record<string, string> = {
  PLANIFIE: "bg-slate-50 border-slate-300 text-slate-800", CONFIRME: "bg-sky-50 border-sky-400 text-sky-900",
  ARRIVE: "bg-amber-50 border-amber-400 text-amber-900", TERMINE: "bg-emerald-50 border-emerald-400 text-emerald-900",
  ANNULE: "bg-rose-50 border-rose-300 text-rose-800 line-through opacity-60", ABSENT: "bg-zinc-100 border-zinc-300 text-zinc-600 opacity-70",
};
const HOUR_PX = 64;

export default async function Agenda({ searchParams }: { searchParams: Promise<{ date?: string; view?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const s = await getSettings();
  const view = sp.view ?? "week";
  const ref = sp.date ? parseISO(sp.date) : new Date();
  const days = view === "day" ? [startOfDay(ref)] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(ref, { weekStartsOn: 1 }), i));
  const from = days[0], to = endOfDay(days[days.length - 1]);
  const appts = await db.appointment.findMany({ where: { start: { gte: from, lte: to } }, include: { patient: true }, orderBy: { start: "asc" } });
  // Masquer le dimanche s'il est vide
  const shownDays = view === "week" ? days.filter((d) => d.getDay() !== 0 || appts.some((a) => isSameDay(a.start, d))) : days;
  const open = Math.min(s.openingHour, ...appts.map((a) => a.start.getHours()));
  const close = Math.max(s.closingHour, ...appts.map((a) => a.end.getHours() + (a.end.getMinutes() ? 1 : 0)));
  const hours = Array.from({ length: close - open }, (_, i) => open + i);
  const step = view === "day" ? 1 : 7;
  const q = (d: Date, v = view) => `/agenda?date=${format(d, "yyyy-MM-dd")}&view=${v}`;
  const slotsPerHour = Math.max(1, Math.floor(60 / s.slotMinutes));
  const now = new Date();

  return (
    <div>
      <PageHeader
        title="Agenda"
        subtitle={view === "day" ? format(ref, "EEEE d MMMM yyyy", { locale: fr }) : `Semaine du ${format(days[0], "d MMMM", { locale: fr })} au ${format(days[6], "d MMMM yyyy", { locale: fr })}`}
        actions={<Link href="/agenda/nouveau" className="btn-primary"><Plus size={16} />Nouveau RDV</Link>}
      />
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex">
          <Link href={q(addDays(ref, -step))} className="btn-secondary rounded-r-none px-3"><ChevronLeft size={16} /></Link>
          <Link href={q(new Date())} className="btn-secondary rounded-none border-x-0">Aujourd&apos;hui</Link>
          <Link href={q(addDays(ref, step))} className="btn-secondary rounded-l-none px-3"><ChevronRight size={16} /></Link>
        </div>
        <form className="flex gap-2"><input type="hidden" name="view" value={view} /><input type="date" name="date" defaultValue={format(ref, "yyyy-MM-dd")} className="input w-auto" /><button className="btn-secondary">Aller</button></form>
        <div className="ml-auto flex rounded-xl border border-slate-200 bg-white p-1">
          {[["day", "Jour"], ["week", "Semaine"], ["list", "Liste"]].map(([k, l]) => (
            <Link key={k} href={q(ref, k)} className={cn("px-3 py-1.5 text-sm rounded-lg", view === k ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50")}>{l}</Link>
          ))}
        </div>
      </div>

      {view === "list" ? (
        <div className="card overflow-hidden">
          {appts.length === 0 ? <Empty icon={CalendarDays} title="Aucun rendez-vous cette semaine" /> : days.map((d) => {
            const list = appts.filter((a) => isSameDay(a.start, d));
            if (!list.length) return null;
            return (
              <div key={d.toISOString()}>
                <p className="px-5 py-2 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">{format(d, "EEEE d MMMM", { locale: fr })} · {list.length} RDV</p>
                <ul className="divide-y divide-slate-100">{list.map((a) => (
                  <li key={a.id}><Link href={`/agenda/${a.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-brand-50/40">
                    <span className="w-24 text-sm font-semibold text-brand-700">{format(a.start, "HH:mm")}–{format(a.end, "HH:mm")}</span>
                    <span className="flex-1 min-w-0"><b className="font-medium">{fullName(a.patient)}</b><span className="text-sm text-slate-500"> · {a.type}{a.reason ? ` · ${a.reason}` : ""}</span></span>
                    <Badge cls={APPT_STATUS[a.status]?.cls}>{APPT_STATUS[a.status]?.label}</Badge>
                  </Link></li>
                ))}</ul>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <div className="min-w-[720px]" style={{ display: "grid", gridTemplateColumns: `56px repeat(${shownDays.length}, minmax(0,1fr))` }}>
            <div className="border-b border-slate-100" />
            {shownDays.map((d) => (
              <Link key={d.toISOString()} href={q(d, "day")} className={cn("border-b border-l border-slate-100 py-2.5 text-center", isSameDay(d, now) && "bg-brand-50")}>
                <p className="text-xs uppercase text-slate-500">{format(d, "EEE", { locale: fr })}</p>
                <p className={cn("text-lg font-semibold", isSameDay(d, now) && "text-brand-700")}>{format(d, "d")}</p>
              </Link>
            ))}
            <div className="relative">
              {hours.map((h) => <div key={h} style={{ height: HOUR_PX }} className="text-[11px] text-slate-400 text-right pr-2 -mt-1.5">{h}:00</div>)}
            </div>
            {shownDays.map((d) => {
              const list = appts.filter((a) => isSameDay(a.start, d));
              return (
                <div key={d.toISOString()} className="relative border-l border-slate-100" style={{ height: hours.length * HOUR_PX }}>
                  {hours.map((h) => Array.from({ length: slotsPerHour }, (_, k) => {
                    const t = new Date(d); t.setHours(h, k * s.slotMinutes, 0, 0);
                    return (
                      <Link key={`${h}-${k}`} href={`/agenda/nouveau?start=${format(t, "yyyy-MM-dd'T'HH:mm")}`}
                        className={cn("block hover:bg-brand-50/70 group", k === 0 ? "border-t border-slate-100" : "border-t border-dashed border-slate-50")}
                        style={{ height: HOUR_PX / slotsPerHour }} title={`Nouveau RDV à ${format(t, "HH:mm")}`}>
                        <span className="hidden group-hover:block text-[10px] text-brand-600 pl-1">+ {format(t, "HH:mm")}</span>
                      </Link>
                    );
                  }))}
                  {isSameDay(d, now) && now.getHours() >= open && now.getHours() < close && (
                    <div className="absolute left-0 right-0 border-t-2 border-rose-500 z-10 pointer-events-none" style={{ top: ((now.getHours() - open) * 60 + now.getMinutes()) / 60 * HOUR_PX }} />
                  )}
                  {list.map((a) => {
                    const top = ((a.start.getHours() - open) * 60 + a.start.getMinutes()) / 60 * HOUR_PX;
                    const h = Math.max(22, ((a.end.getTime() - a.start.getTime()) / 60000) / 60 * HOUR_PX - 2);
                    const overlaps = list.filter((b) => b.start < a.end && b.end > a.start);
                    const idx = overlaps.indexOf(a);
                    const w = 100 / overlaps.length;
                    return (
                      <Link key={a.id} href={`/agenda/${a.id}`}
                        className={cn("absolute rounded-lg border-l-4 px-2 py-1 text-xs shadow-sm overflow-hidden hover:shadow-md hover:z-20 transition", COLORS[a.status])}
                        style={{ top: top + 1, height: h, left: `calc(${idx * w}% + 2px)`, width: `calc(${w}% - 4px)` }}>
                        <p className="font-semibold truncate">{format(a.start, "HH:mm")} {a.patient.lastName.toUpperCase()} {a.patient.firstName}</p>
                        {h > 34 && <p className="truncate opacity-75">{a.type}{a.reason ? ` · ${a.reason}` : ""}</p>}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-3 mt-4 text-xs text-slate-500">
        {Object.entries(APPT_STATUS).map(([k, v]) => <span key={k} className="flex items-center gap-1.5"><span className={cn("h-3 w-3 rounded border-l-4", COLORS[k])} />{v.label}</span>)}
      </div>
    </div>
  );
}
