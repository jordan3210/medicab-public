"use client";
import { useActionState } from "react";
import { CalendarDays, FileText, MessageCircle, ShieldCheck } from "lucide-react";
import { login } from "./actions";
import Logo from "@/components/Logo";
import Zellige from "@/components/Zellige";

const POINTS = [
  { icon: CalendarDays, text: "L'agenda du jour et la salle d'attente en un coup d'œil" },
  { icon: FileText, text: "Consultation, ordonnance et facture en quelques clics" },
  { icon: MessageCircle, text: "Les rappels de rendez-vous prêts à partir sur WhatsApp" },
];

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-porcelaine">
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-nuit p-12 text-white">
        <Zellige className="absolute inset-0" opacity={0.09} size={64} />
        <div className="absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand-600/35 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <Logo size={44} />
          <span className="font-display text-xl font-semibold">MediCab</span>
        </div>
        <div className="relative max-w-lg">
          <h1 className="font-display text-[3.2rem] font-semibold leading-[1.05]">Votre cabinet, simplement.</h1>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-[1.05rem] text-white/85">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white/10"><Icon size={17} /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-white/60"><ShieldCheck size={16} />Connexion chiffrée. Chaque personne ne voit que ce que son rôle autorise.</p>
      </aside>

      <main className="flex items-center justify-center p-6">
        <form action={action} className="w-full max-w-sm">
          <div className="lg:hidden mb-10 flex items-center gap-3">
            <Logo size={44} />
            <span className="font-display text-2xl font-semibold">MediCab</span>
          </div>
          <h2 className="text-[2rem] font-semibold leading-tight">Bonjour</h2>
          <p className="mt-2 text-slate-600">Connectez-vous pour ouvrir le cabinet.</p>
          <div className="mt-8 space-y-5">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" required className="input" placeholder="vous@cabinet.ma" autoComplete="username" inputMode="email" />
            </div>
            <div>
              <label className="label" htmlFor="password">Mot de passe</label>
              <input id="password" name="password" type="password" required className="input" autoComplete="current-password" />
            </div>
            {state?.error && <p role="alert" className="rounded-xl bg-[#fdf0f2] px-3.5 py-2.5 text-sm font-semibold text-grenade">{state.error}</p>}
            <button disabled={pending} className="btn-primary w-full min-h-12 text-base">{pending ? "Connexion…" : "Se connecter"}</button>
          </div>
          <p className="mt-8 text-sm text-slate-500">Mot de passe oublié ? L&apos;administrateur du cabinet peut le réinitialiser dans Paramètres.</p>
        </form>
      </main>
    </div>
  );
}
