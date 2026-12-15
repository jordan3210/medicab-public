"use client";
import { useActionState } from "react";
import { createFirstAccount } from "./actions";

export default function Form() {
  const [state, action, pending] = useActionState(createFirstAccount, null);
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="name">Votre nom</label><input id="name" name="name" className="input" placeholder="Dr. Ghizlane …" required autoComplete="name" /></div>
      <div><label className="label" htmlFor="cabinetName">Nom du cabinet</label><input id="cabinetName" name="cabinetName" className="input" placeholder="Cabinet du Dr. …" /></div>
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" className="input" required autoComplete="email" /></div>
      <div><label className="label" htmlFor="password">Mot de passe (8 caractères minimum)</label><input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" /></div>
      <div><label className="label" htmlFor="confirm">Confirmer le mot de passe</label><input id="confirm" name="confirm" type="password" className="input" required minLength={8} autoComplete="new-password" /></div>
      {state?.error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full min-h-12 text-base">{pending ? "Création…" : "Créer mon compte"}</button>
    </form>
  );
}
