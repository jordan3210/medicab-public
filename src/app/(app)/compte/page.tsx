"use client";
import { useActionState } from "react";
import { changeOwnPassword } from "../parametres/actions";

export default function Compte() {
  const [state, action, pending] = useActionState(changeOwnPassword, null);
  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-semibold mb-6">Mon compte</h1>
      <form action={action} className="card p-5 space-y-4">
        <h2 className="font-semibold">Changer mon mot de passe</h2>
        <div><label className="label">Mot de passe actuel</label><input name="current" type="password" required className="input" /></div>
        <div><label className="label">Nouveau mot de passe</label><input name="next" type="password" minLength={6} required className="input" /></div>
        <div><label className="label">Confirmation</label><input name="confirm" type="password" minLength={6} required className="input" /></div>
        {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
        <button disabled={pending} className="btn-primary w-full">Enregistrer</button>
      </form>
    </div>
  );
}
