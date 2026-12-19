"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Users, CalendarDays, Stethoscope, Package, Receipt, Bell, History, Database, Settings, Menu, X, LogOut,
  MessageSquareHeart, Video, KeyRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Logo from "./Logo";
import Zellige from "./Zellige";

type Item = { href: string; label: string; icon: typeof Users; perm?: string };
const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Au quotidien",
    items: [
      { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/accueil", label: "Accueil & Alertes", icon: MessageSquareHeart },
      { href: "/agenda", label: "Agenda", icon: CalendarDays },
      { href: "/patients", label: "Patients", icon: Users },
      { href: "/consultations", label: "Consultations", icon: Stethoscope, perm: "medical" },
      { href: "/rappels", label: "Rappels", icon: Bell },
    ],
  },
  {
    title: "Sécurité & Salle",
    items: [
      { href: "/cameras", label: "Caméras & Cast", icon: Video, perm: "medical" },
      { href: "/acces", label: "Porte esthétique", icon: KeyRound },
    ],
  },
  {
    title: "Gestion",
    items: [
      { href: "/facturation", label: "Facturation", icon: Receipt },
      { href: "/stock", label: "Stock", icon: Package },
    ],
  },
  {
    title: "Cabinet",
    items: [
      { href: "/historique", label: "Historique", icon: History },
      { href: "/donnees", label: "Import / Export", icon: Database, perm: "data" },
      { href: "/parametres", label: "Paramètres", icon: Settings, perm: "admin" },
    ],
  },
];
/** Onglets du bas sur téléphone : les 4 écrans les plus utilisés + le menu complet */
const TABS: Item[] = [
  { href: "/dashboard", label: "Accueil", icon: LayoutDashboard },
  { href: "/accueil", label: "Alertes", icon: MessageSquareHeart },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/patients", label: "Patients", icon: Users },
];
const PERMS: Record<string, string[]> = { medical: ["ADMIN", "MEDECIN"], data: ["ADMIN", "MEDECIN"], admin: ["ADMIN"] };
const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrateur", MEDECIN: "Médecin", SECRETAIRE: "Assistante" };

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
  useEffect(() => setOpen(false), [path]);
  const isActive = (href: string) => path === href || path.startsWith(href + "/");
  const allowed = (i: Item) => !i.perm || PERMS[i.perm].includes(user.role);

  const nav = (
    <nav aria-label="Navigation principale" className="flex flex-col gap-6">
      {GROUPS.map((g) => {
        const items = g.items.filter(allowed);
        if (!items.length) return null;
        return (
          <div key={g.title}>
            <p className="px-3 pb-2 text-[0.8rem] font-semibold text-white/45">{g.title}</p>
            <ul className="flex flex-col gap-0.5">
              {items.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.97rem] transition-colors",
                        active ? "bg-brand-600 font-semibold text-white" : "text-white/75 hover:bg-white/8 hover:text-white",
                      )}
                    >
                      <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
                      <span className="flex-1">{label}</span>
                      {badges[href] ? <span className="badge bg-grenade text-white tabular" aria-label={`${badges[href]} à traiter`}>{badges[href]}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="relative mt-4 flex items-center gap-3 rounded-2xl bg-white/6 p-2.5">
      <div className="grid size-10 shrink-0 place-items-center rounded-full bg-laiton font-display text-base font-semibold text-nuit">
        {user.name.replace(/^Dr\.?\s*/i, "").slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <Link href="/compte" className="block truncate font-semibold text-white hover:underline">{user.name}</Link>
        <p className="text-[0.82rem] text-white/55">{ROLE_LABEL[user.role] ?? user.role}</p>
      </div>
      <form action={logout}>
        <button className="grid size-10 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white" title="Se déconnecter" aria-label="Se déconnecter"><LogOut size={18} /></button>
      </form>
    </div>
  );

  const brand = (
    <Link href="/dashboard" className="flex items-center gap-3 px-1">
      <Logo size={40} />
      <div className="min-w-0">
        <p className="font-display text-lg font-semibold leading-tight text-white">MediCab</p>
        <p className="truncate text-[0.82rem] text-white/55">{cabinet}</p>
      </div>
    </Link>
  );

  const panel = (
    <>
      <div className="mb-8">{brand}</div>
      <div className="relative flex-1 overflow-y-auto pr-1">{nav}</div>
      {footer}
    </>
  );

  return (
    <>
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-68 flex-col overflow-hidden bg-nuit p-4 lg:flex">
        <Zellige className="absolute inset-x-0 bottom-0 h-56 [mask-image:linear-gradient(to_top,black,transparent)]" opacity={0.08} size={48} />
        {panel}
      </aside>

      {/* Téléphone : barre du haut */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[#e3e6ef] bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <Logo size={34} />
          <span className="min-w-0">
            <span className="block font-display font-semibold leading-tight">MediCab</span>
            <span className="block max-w-[50vw] truncate text-xs text-slate-500">{cabinet}</span>
          </span>
        </Link>
        <Link href="/compte" className="grid size-10 place-items-center rounded-full bg-laiton font-display font-semibold text-nuit" aria-label="Mon compte">
          {user.name.replace(/^Dr\.?\s*/i, "").slice(0, 1).toUpperCase()}
        </Link>
      </header>

      {/* Téléphone : onglets du bas, comme une application */}
      <nav aria-label="Navigation rapide" className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#e3e6ef] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.75rem]", active ? "font-semibold text-brand-700" : "text-slate-500")}>
              <span className={cn("grid h-8 w-14 place-items-center rounded-full transition-colors", active && "bg-brand-100")}><Icon size={21} strokeWidth={active ? 2.3 : 1.8} /></span>
              {label}
              {badges[href] ? <span className="absolute right-[18%] top-2 grid min-w-5 place-items-center rounded-full bg-grenade px-1 text-[0.7rem] font-semibold text-white">{badges[href]}</span> : null}
            </Link>
          );
        })}
        <button onClick={() => setOpen(true)} className="flex min-h-16 flex-col items-center justify-center gap-1 text-[0.75rem] text-slate-500" aria-label="Ouvrir le menu complet">
          <span className="grid h-8 w-14 place-items-center rounded-full"><Menu size={21} /></span>
          Menu
        </button>
      </nav>

      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-nuit/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[19rem] max-w-[85vw] flex-col overflow-hidden bg-nuit p-4">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-3 grid size-10 place-items-center rounded-xl text-white/70 hover:bg-white/10" aria-label="Fermer le menu"><X size={20} /></button>
            {panel}
          </div>
        </div>
      )}
    </>
  );
}
