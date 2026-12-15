import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, getSettings } from "@/lib/db";
import { fmtDate, fullName } from "@/lib/utils";
import { Sheet } from "../../Letterhead";

export default async function PrintCertificate({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ jours?: string; type?: string }> }) {
  await requireUser("medical"); // document médical : jamais pour le rôle Secrétaire
  const { id } = await params;
  const sp = await searchParams;
  const s = await getSettings();
  const c = await db.consultation.findUnique({ where: { id }, include: { patient: true } });
  if (!c) notFound();
  const days = Number(sp.jours) || 0;
  const type = sp.type ?? (days ? "repos" : "aptitude");
  const civ = c.patient.gender === "F" ? "Mme" : "M.";
  return (
    <>
      <form className="no-print mx-auto max-w-[210mm] mb-3 flex flex-wrap gap-2 items-end bg-white rounded-xl p-3 shadow">
        <div><label className="label">Type</label>
          <select name="type" defaultValue={type} className="input">
            <option value="repos">Arrêt / repos</option><option value="aptitude">Aptitude</option><option value="presence">Présence</option>
          </select></div>
        <div><label className="label">Jours de repos</label><input name="jours" type="number" min={0} defaultValue={days} className="input w-28" /></div>
        <button className="btn-secondary">Mettre à jour</button>
      </form>
      <Sheet s={s}>
        <p className="text-right text-slate-600 mb-12">{s.city ? `${s.city}, le ` : "Le "}{fmtDate(new Date(), "d MMMM yyyy")}</p>
        <h1 className="text-center text-2xl font-semibold tracking-[0.2em] text-brand-800 mb-12">CERTIFICAT MÉDICAL</h1>
        <div className="space-y-5 text-[15px] leading-8">
          <p>Je soussigné(e), <b>{s.doctorName}</b>, {s.specialty.toLowerCase()}, certifie avoir examiné ce jour {fmtDate(c.date, "d MMMM yyyy")} :</p>
          <p className="pl-6"><b>{civ} {fullName(c.patient)}</b>{c.patient.birthDate ? `, né(e) le ${fmtDate(c.patient.birthDate)}` : ""}{c.patient.cin ? `, CIN ${c.patient.cin}` : ""}.</p>
          {type === "repos" && <p>Son état de santé nécessite un repos de <b>{days || "___"} jour(s)</b> à compter du {fmtDate(c.date)}, sauf complications.</p>}
          {type === "aptitude" && <p>Et n&apos;avoir constaté, ce jour, aucun signe clinique apparent contre-indiquant la pratique d&apos;une activité normale / sportive.</p>}
          {type === "presence" && <p>S&apos;est présenté(e) à mon cabinet pour consultation ce jour.</p>}
          <p>Certificat établi à la demande de l&apos;intéressé(e) et remis en main propre pour servir et valoir ce que de droit.</p>
        </div>
        <div className="mt-20 text-right"><p className="text-slate-500 text-xs">Signature et cachet</p><div className="h-24" /></div>
      </Sheet>
    </>
  );
}
