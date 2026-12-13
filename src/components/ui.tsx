import Link from "next/link";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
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
    brand: "bg-brand-50 text-brand-700", amber: "bg-amber-50 text-amber-700", rose: "bg-rose-50 text-rose-700",
    sky: "bg-sky-50 text-sky-700", violet: "bg-violet-50 text-violet-700",
  };
  const inner = (
    <div className="card p-5 h-full transition hover:shadow-md">
      <div className="flex items-start justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <div className={cn("grid h-9 w-9 place-items-center rounded-xl", tones[tone])}><Icon size={18} /></div>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600 mb-3"><Icon size={22} /></div>
      <p className="font-medium">{title}</p>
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
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <h2 className="font-semibold">{title}</h2>
        {actions && <div className="flex gap-2 no-print">{actions}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function Info({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-sm font-medium mt-0.5 whitespace-pre-line">{value || <span className="text-slate-300">—</span>}</p>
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
