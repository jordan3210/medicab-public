"use client";
import { useActionState } from "react";
import { login } from "./actions";
import { Stethoscope } from "lucide-react";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 p-12 text-white">
        <div className="flex items-center gap-3 text-lg font-semibold">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><Stethoscope size={22} /></div>
          MediCab
        </div>
        <div>
          <h1 className="text-4xl font-semibold leading-tight">Votre cabinet,<br />parfaitement organisé.</h1>
          <p className="mt-4 max-w-md text-brand-100">Dossiers patients, agenda, consultations, ordonnances, stock, facturation et rappels — au même endroit, sur ordinateur comme sur mobile.</p>
        </div>
        <p className="text-sm text-brand-200">Données hébergées localement · Accès sécurisé par rôle</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form action={action} className="w-full max-w-sm space-y-5">
          <div className="lg:hidden flex items-center gap-2 text-brand-700 font-semibold text-lg"><Stethoscope /> MediCab</div>
          <div>
            <h2 className="text-2xl font-semibold">Connexion</h2>
            <p className="text-sm text-slate-500 mt-1">Accédez à l&apos;espace du cabinet</p>
          </div>
          <div>
            <label className="label">Email</label>
            <input name="email" type="email" required className="input" placeholder="vous@cabinet.ma" autoComplete="username" />
          </div>
          <div>
            <label className="label">Mot de passe</label>
            <input name="password" type="password" required className="input" autoComplete="current-password" />
          </div>
          {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
          <button disabled={pending} className="btn-primary w-full py-2.5">{pending ? "Connexion…" : "Se connecter"}</button>
        </form>
      </div>
    </div>
  );
}
