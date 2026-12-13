"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Users, CalendarDays, Stethoscope, Package, Receipt, Bell, History, Database, Settings, Menu, X, LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/consultations", label: "Consultations", icon: Stethoscope, perm: "medical" },
  { href: "/facturation", label: "Facturation", icon: Receipt },
  { href: "/stock", label: "Stock", icon: Package },
  { href: "/rappels", label: "Rappels", icon: Bell },
  { href: "/historique", label: "Historique", icon: History },
  { href: "/donnees", label: "Import / Export", icon: Database, perm: "data" },
  { href: "/parametres", label: "Paramètres", icon: Settings, perm: "admin" },
];
const PERMS: Record<string, string[]> = { medical: ["ADMIN", "MEDECIN"], data: ["ADMIN", "MEDECIN"], admin: ["ADMIN"] };

export default function Sidebar({
  user, cabinet, badges, logout,
}: {
  user: { name: string; role: string };
  cabinet: string;
  badges: Record<string, number>;
  logout: () => Promise<void>;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !n.perm || PERMS[n.perm].includes(user.role));

  const nav = (
    <nav className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
              active ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-brand-50 hover:text-brand-800",
            )}
          >
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {badges[href] ? (
              <span className={cn("badge", active ? "bg-white/20 text-white" : "bg-rose-100 text-rose-700")}>{badges[href]}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="border-t border-slate-100 pt-3 mt-3">
      <div className="flex items-center gap-3 px-2">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-brand-700 font-semibold text-sm">
          {user.name.replace("Dr. ", "").slice(0, 1)}
        </div>
        <div className="flex-1 min-w-0">
          <Link href="/compte" onClick={() => setOpen(false)} className="text-sm font-medium truncate block hover:text-brand-700">{user.name}</Link>
          <p className="text-xs text-slate-500">{user.role === "ADMIN" ? "Administrateur" : user.role === "MEDECIN" ? "Médecin" : "Secrétaire"}</p>
        </div>
        <form action={logout}>
          <button className="btn-ghost p-2" title="Se déconnecter"><LogOut size={16} /></button>
        </form>
      </div>
    </div>
  );

  const brand = (
    <div className="flex items-center gap-2.5 px-2 mb-6">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Stethoscope size={19} /></div>
      <div className="min-w-0">
        <p className="font-semibold leading-tight">MediCab</p>
        <p className="text-xs text-slate-500 truncate">{cabinet}</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-white border-r border-slate-200/80 p-4">
        {brand}
        <div className="flex-1 overflow-y-auto">{nav}</div>
        {footer}
      </aside>
      <header className="no-print lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white/90 backdrop-blur border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2 font-semibold"><Stethoscope size={20} className="text-brand-600" /> MediCab</div>
        <button onClick={() => setOpen(true)} className="btn-ghost p-2" aria-label="Menu"><Menu /></button>
      </header>
      {open && (
        <div className="no-print lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-white p-4 flex flex-col">
            <div className="flex justify-between items-start">{brand}<button onClick={() => setOpen(false)} className="btn-ghost p-2"><X size={18} /></button></div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
            {footer}
          </div>
        </div>
      )}
    </>
  );
}
