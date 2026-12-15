import { redirect } from "next/navigation";
import { Users, CalendarDays, FileText, MessageCircle, Smartphone, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db, getSettings } from "@/lib/db";
import SubmitButton from "@/components/SubmitButton";
import Logo from "@/components/Logo";
import Zellige from "@/components/Zellige";
import { startDemo, startReal } from "./actions";

export const dynamic = "force-dynamic";

const FEATURES = [
  { icon: Users, label: "Dossiers patients" },
  { icon: CalendarDays, label: "Agenda" },
  { icon: FileText, label: "Ordonnances à imprimer" },
  { icon: MessageCircle, label: "Rappels WhatsApp" },
  { icon: Smartphone, label: "Sur votre téléphone" },
  { icon: ShieldCheck, label: "Sauvegardes automatiques" },
];

export default async function Bienvenue() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  const s = await getSettings();
  const hasPatients = (await db.patient.count()) > 0;
  const prenom = s.doctorName.replace(/^Dr\.?\s*/i, "").trim() || user.name;

  return (
    <div className="relative min-h-screen overflow-hidden bg-nuit text-white">
      <Zellige className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" opacity={0.1} size={72} />
      <div className="absolute -left-40 top-1/3 size-[36rem] rounded-full bg-brand-600/30 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto max-w-5xl px-6 py-10 sm:py-16">
        <div className="flex items-center gap-3">
          <Logo size={44} />
          <span className="font-display text-xl font-semibold">MediCab</span>
        </div>

        <h1 className="mt-14 max-w-3xl text-[2.6rem] sm:text-[3.6rem] font-semibold leading-[1.02]">Bienvenue, Dr. {prenom}.</h1>
        <p className="mt-5 max-w-2xl text-[1.15rem] leading-relaxed text-white/75">
          Votre cabinet est prêt. Patients, agenda, consultations, ordonnances, factures, stock et rappels :
          tout se trouve ici, sur l&apos;ordinateur comme sur le téléphone.
        </p>

        <ul className="mt-8 flex flex-wrap gap-2.5">
          {FEATURES.map(({ icon: Icon, label }) => (
            <li key={label} className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/6 px-3.5 py-1.5 text-[0.92rem] text-white/85">
              <Icon size={16} className="text-[#f2c14e]" />{label}
            </li>
          ))}
        </ul>

        <h2 className="mt-16 text-[1.4rem] font-semibold">Par où voulez-vous commencer ?</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-[1.15fr_1fr]">
          <form action={startDemo} className="flex flex-col rounded-[1.75rem] bg-white p-8 text-encre shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)]">
            <span className="self-start rounded-full bg-[#fbefd5] px-3 py-1 text-[0.85rem] font-semibold text-[#6b4a08]">Conseillé pour une première visite</span>
            <h3 className="mt-5 text-[1.7rem] font-semibold leading-tight">Explorer un cabinet fictif</h3>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-slate-600">
              40 patients imaginaires, six mois de consultations et un agenda bien rempli : vous voyez tout de suite à quoi ressemble une journée avec MediCab.
            </p>
            <p className="mt-3 text-[0.92rem] text-slate-500">Quand vous êtes prête, un bouton efface tout pour accueillir vos vrais patients.</p>
            <div className="mt-auto pt-7">
              {hasPatients ? (
                <p className="text-[0.95rem] font-semibold text-[#8a5a00]">Indisponible : le cabinet contient déjà des patients.</p>
              ) : (
                <SubmitButton className="btn-primary w-full min-h-13 text-[1.05rem]" pendingText="Préparation du cabinet, quelques secondes…">
                  Découvrir MediCab
                </SubmitButton>
              )}
            </div>
          </form>

          <form action={startReal} className="flex flex-col rounded-[1.75rem] border border-white/15 bg-white/6 p-8 backdrop-blur">
            <h3 className="text-[1.7rem] font-semibold leading-tight">Commencer avec mon cabinet</h3>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-white/75">Un cabinet vide, prêt pour vos premiers patients. Une courte liste vous guide pour les réglages.</p>
            <div className="mt-auto pt-7">
              <SubmitButton className="btn w-full min-h-13 border border-white/25 bg-transparent text-[1.05rem] text-white hover:bg-white/10" pendingText="Un instant…">
                Commencer avec mon cabinet
              </SubmitButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
