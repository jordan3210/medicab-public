import Link from "next/link";
import { CheckCircle2, Circle, Compass, ArrowRight } from "lucide-react";
import { db, getSettings, IS_WEB } from "@/lib/db";
import { finishTour } from "@/app/bienvenue/actions";
import { cn } from "@/lib/utils";

type Step = { href: string; title: string; text: string; done?: boolean };

/** Visite guidée (mode découverte) ou « Premiers pas » (vrai cabinet), en haut du tableau de bord */
export default async function Tour() {
  const s = await getSettings();
  if (s.tourDone) return null;

  let title: string, intro: string, steps: Step[];
  if (s.demoMode) {
    title = "Visite guidée, 5 minutes";
    intro = "Cliquez sur chaque étape : tout est fictif, vous ne pouvez rien casser.";
    steps = [
      { href: "/agenda", title: "L'agenda de la semaine", text: "Cliquez sur un rendez-vous pour le confirmer, marquer le patient arrivé ou démarrer la consultation." },
      { href: "/patients", title: "Un dossier patient", text: "Antécédents, allergies, consultations, ordonnances et factures, tout au même endroit." },
      { href: "/consultations/nouvelle", title: "Faire une consultation", text: "Constantes, diagnostic et ordonnance, puis imprimez l'ordonnance en un clic." },
      { href: "/rappels", title: "Rappeler les patients de demain", text: "Le bouton WhatsApp prépare le message : il ne reste qu'à appuyer sur Envoyer." },
      { href: "/parametres", title: "MediCab sur votre téléphone", text: "Scannez le QR code avec le téléphone connecté au wifi du cabinet." },
    ];
  } else {
    const [patients, appts, users] = await Promise.all([db.patient.count(), db.appointment.count(), db.user.count()]);
    title = "Premiers pas";
    intro = "Quelques réglages pour que MediCab soit vraiment à vous. Chaque étape se coche toute seule.";
    steps = [
      { href: "/parametres", title: "Compléter l'en-tête des ordonnances", text: "Adresse, téléphone et INPE apparaissent sur les ordonnances et factures.", done: !!(s.address && s.inpe) },
      { href: "/patients/nouveau", title: "Ajouter votre premier patient", text: "Ou importez votre liste existante depuis Excel (menu Import / Export).", done: patients > 0 },
      { href: "/agenda/nouveau", title: "Prendre un premier rendez-vous", text: "Les rappels WhatsApp se préparent ensuite automatiquement.", done: appts > 0 },
      IS_WEB
        ? { href: "/parametres", title: "MediCab sur votre téléphone", text: "Scannez le QR code de Paramètres, puis « Ajouter à l'écran d'accueil »." }
        : { href: "/parametres", title: "Protéger vos données", text: "Indiquez une clé USB ou OneDrive dans « Copie des sauvegardes ».", done: !!s.backupCopyDir },
      { href: "/parametres", title: "Créer le compte de la secrétaire", text: "Elle gère l'agenda et l'accueil, sans accès aux données médicales.", done: users > 1 },
    ];
  }
  const done = steps.filter((x) => x.done).length;

  return (
    <div className="card overflow-hidden border-brand-200">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-600 px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <Compass size={22} />
          <div>
            <h2 className="font-semibold">{title}</h2>
            <p className="text-[0.92rem] text-white/80">{intro}</p>
          </div>
        </div>
        <form action={finishTour}><button className="btn btn-sm bg-white/15 text-white hover:bg-white/25">{s.demoMode ? "Terminer la visite" : "Masquer"}</button></form>
      </div>
      <ol className="grid gap-px bg-slate-100 sm:grid-cols-2 xl:grid-cols-5">
        {steps.map((st, i) => (
          <li key={st.title} className="bg-white">
            <Link href={st.href} className="group flex h-full flex-col gap-2 p-4 hover:bg-brand-50">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                {st.done ? <CheckCircle2 size={18} className="text-emerald-600" /> : s.demoMode ? <span className="grid size-6 place-items-center rounded-full bg-brand-100 text-xs text-brand-700">{i + 1}</span> : <Circle size={18} className="text-slate-300" />}
                <span className={cn(st.done && "text-slate-400 line-through")}>{st.title}</span>
              </span>
              <span className="text-xs text-slate-500">{st.text}</span>
              <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-brand-700 opacity-70 group-hover:opacity-100">Y aller <ArrowRight size={12} /></span>
            </Link>
          </li>
        ))}
      </ol>
      {!s.demoMode && <div className="px-5 py-2 text-xs text-slate-500">{done}/{steps.length} étapes terminées</div>}
    </div>
  );
}
