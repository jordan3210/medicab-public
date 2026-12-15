import { redirect } from "next/navigation";
import { Sparkles, Stethoscope, CalendarDays, Users, FileText, MessageCircle, Smartphone, ShieldCheck, ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db, getSettings } from "@/lib/db";
import SubmitButton from "@/components/SubmitButton";
import { startDemo, startReal } from "./actions";

export const dynamic = "force-dynamic";

export default async function Bienvenue() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  const s = await getSettings();
  const hasPatients = (await db.patient.count()) > 0;
  const prenom = s.doctorName.replace(/^Dr\.?\s*/i, "").trim() || user.name;

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
      <div className="mx-auto max-w-5xl px-6 py-12 sm:py-20">
        <div className="flex items-center gap-3 text-brand-100">
          <div className="grid size-11 place-items-center rounded-2xl bg-white/15 backdrop-blur"><Stethoscope size={22} /></div>
          <span className="text-lg font-semibold tracking-tight">MediCab</span>
        </div>

        <h1 className="mt-10 text-4xl sm:text-5xl font-semibold tracking-tight">Bienvenue, Dr. {prenom}</h1>
        <p className="mt-4 max-w-2xl text-lg text-brand-100">
          Votre cabinet est installé. Tout ce dont vous avez besoin au quotidien est réuni ici : vos patients, votre agenda,
          vos consultations et ordonnances, la facturation, le stock et les rappels WhatsApp.
        </p>

        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          {[[Users, "Dossiers patients"], [CalendarDays, "Agenda"], [FileText, "Ordonnances imprimables"], [MessageCircle, "Rappels WhatsApp"], [Smartphone, "Sur votre téléphone"], [ShieldCheck, "Sauvegardes automatiques"]].map(([Icon, label]) => {
            const I = Icon as typeof Users;
            return <span key={label as string} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur"><I size={15} />{label as string}</span>;
          })}
        </div>

        <h2 className="mt-14 text-xl font-semibold">Comment voulez-vous commencer ?</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <form action={startDemo} className="group rounded-3xl bg-white p-7 text-slate-800 shadow-2xl shadow-black/30 ring-4 ring-amber-300/70">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><Sparkles size={16} />Recommandé pour découvrir</div>
            <h3 className="mt-3 text-2xl font-semibold">Explorer un cabinet fictif</h3>
            <p className="mt-2 text-slate-600">
              MediCab se remplit avec 40 patients imaginaires, six mois de consultations et un agenda chargé :
              vous voyez tout de suite à quoi ressemble une vraie journée.
            </p>
            <p className="mt-3 text-sm text-slate-500">Quand vous êtes prête, un bouton efface tout en un clic pour commencer avec vos vrais patients.</p>
            {hasPatients ? (
              <p className="mt-6 text-sm text-amber-700">Indisponible : la base contient déjà des patients.</p>
            ) : (
              <SubmitButton className="btn-primary mt-6 w-full py-3 text-base" pendingText="Préparation du cabinet… (quelques secondes)">
                Découvrir MediCab <ArrowRight size={18} />
              </SubmitButton>
            )}
          </form>

          <form action={startReal} className="rounded-3xl bg-white/10 p-7 ring-1 ring-white/25 backdrop-blur">
            <div className="text-sm font-semibold text-brand-100">Je connais déjà</div>
            <h3 className="mt-3 text-2xl font-semibold">Commencer avec mon cabinet</h3>
            <p className="mt-2 text-brand-100">Un cabinet vide, prêt à recevoir vos premiers patients et rendez-vous.</p>
            <SubmitButton className="btn mt-6 w-full bg-white/15 py-3 text-base text-white hover:bg-white/25" pendingText="Un instant…">
              Commencer <ArrowRight size={18} />
            </SubmitButton>
          </form>
        </div>
      </div>
    </div>
  );
}
