import Link from "next/link";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
      <div>
        <h1 className="text-[1.9rem] sm:text-[2.2rem] font-semibold leading-tight">{title}</h1>
        {subtitle && <p className="text-slate-500 mt-1.5 first-letter:uppercase">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 no-print">{actions}</div>}
    </div>
  );
}

export function Badge({ cls, children }: { cls?: string; children: React.ReactNode }) {
  return <span className={cn("badge", cls ?? "bg-slate-100 text-slate-700")}>{children}</span>;
}

export function StatCard({ label, value, hint, icon: Icon, tone = "brand", href }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; icon: LucideIcon; tone?: "brand" | "amber" | "rose" | "sky" | "violet"; href?: string;
}) {
  const tones = {
    // Couleurs de sens : Majorelle (activité), menthe (encaissé), safran (attention), grenade (impayé / urgent)
    brand: "bg-brand-100 text-brand-700", amber: "bg-[#fbefd5] text-[#8a5a00]", rose: "bg-[#fbe1e6] text-grenade",
    sky: "bg-[#e3eefb] text-[#1f5fa8]", violet: "bg-[#dcf3ea] text-menthe",
  };
  const inner = (
    <div className={cn("card p-5 h-full transition-colors", href && "hover:border-brand-300")}>
      <div className="flex items-center gap-3">
        <div className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tones[tone])}><Icon size={19} /></div>
        <p className="text-[0.92rem] font-semibold text-slate-600">{label}</p>
      </div>
      <p className="mt-4 whitespace-nowrap font-display text-[clamp(1.45rem,1.1rem+0.9vw,1.9rem)] font-semibold leading-none tabular">{value}</p>
      {hint && <p className="mt-2 text-[0.85rem] text-slate-500">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 mb-4"><Icon size={24} /></div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <div className="text-sm text-slate-500 mt-1">{children}</div>}
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

export function Section({ title, actions, children, className }: { title: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("card", className)}>
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#eef0f5]">
        <h2 className="text-[1.12rem] font-semibold">{title}</h2>
        {actions && <div className="flex gap-2 no-print">{actions}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function Info({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.82rem] text-slate-500">{label}</p>
      <p className="font-semibold mt-0.5 whitespace-pre-line">{value || <span className="text-slate-300">—</span>}</p>
    </div>
  );
}

export function Pagination({ page, pages, base }: { page: number; pages: number; base: string }) {
  if (pages <= 1) return null;
  const sep = base.includes("?") ? "&" : "?";
  return (
    <div className="flex items-center justify-between px-4 py-3 text-sm text-slate-500">
      <span>Page {page} / {pages}</span>
      <div className="flex gap-2">
        {page > 1 && <Link className="btn-secondary btn-sm" href={`${base}${sep}page=${page - 1}`}>Précédent</Link>}
        {page < pages && <Link className="btn-secondary btn-sm" href={`${base}${sep}page=${page + 1}`}>Suivant</Link>}
      </div>
    </div>
  );
}
