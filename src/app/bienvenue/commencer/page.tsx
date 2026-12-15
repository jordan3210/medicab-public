import Link from "next/link";
import { redirect } from "next/navigation";
import { Rocket, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db, getSettings } from "@/lib/db";
import SubmitButton from "@/components/SubmitButton";
import { endDemo } from "../actions";

export const dynamic = "force-dynamic";

export default async function Commencer() {
  await requireUser("admin");
  const s = await getSettings();
  if (!s.demoMode) redirect("/dashboard");
  const [patients, appts] = await Promise.all([db.patient.count(), db.appointment.count()]);

  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 p-6">
      <form action={endDemo} className="w-full max-w-lg rounded-3xl bg-white p-8 text-slate-800 shadow-2xl">
        <div className="grid size-12 place-items-center rounded-2xl bg-brand-100 text-brand-700"><Rocket size={24} /></div>
        <h1 className="mt-5 text-2xl font-semibold">Prête à commencer pour de vrai ?</h1>
        <p className="mt-3 text-slate-600">
          Les données de découverte vont être effacées : <strong>{patients} patients</strong>, <strong>{appts} rendez-vous</strong>,
          ainsi que les consultations, factures, stock et rappels, <strong>y compris ce que vous avez saisi pendant l&apos;essai</strong>.
        </p>
        <p className="mt-3 flex items-start gap-2 text-sm text-slate-500">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" />
          Vos paramètres et vos comptes utilisateurs sont conservés, et une sauvegarde est faite juste avant, au cas où.
        </p>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link href="/dashboard" className="btn-secondary">Continuer la découverte</Link>
          <SubmitButton className="btn-primary" pendingText="Effacement…">Tout effacer et commencer</SubmitButton>
        </div>
      </form>
    </div>
  );
}
