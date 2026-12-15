import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db, getSettings } from "@/lib/db";
import { age, fmtDate, fullName } from "@/lib/utils";
import { Sheet } from "../../Letterhead";

export default async function PrintRx({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("medical"); // document médical : jamais pour le rôle Secrétaire
  const { id } = await params;
  const s = await getSettings();
  const rx = await db.prescription.findUnique({ where: { id }, include: { items: true, patient: true } });
  if (!rx) notFound();
  return (
    <Sheet s={s}>
      <div className="flex justify-between mb-8">
        <div>
          <p className="text-slate-500 text-xs">Patient(e)</p>
          <p className="font-semibold text-base">{fullName(rx.patient)}</p>
          {rx.patient.birthDate && <p className="text-slate-600">{age(rx.patient.birthDate)} ans</p>}
        </div>
        <p className="text-slate-600">{s.city ? `${s.city}, le ` : "Le "}{fmtDate(rx.date, "d MMMM yyyy")}</p>
      </div>
      <h1 className="text-center text-2xl font-semibold tracking-[0.3em] text-brand-800 mb-8">ORDONNANCE</h1>
      <ol className="space-y-5">
        {rx.items.map((it, i) => (
          <li key={it.id} className="flex gap-3">
            <span className="font-semibold text-brand-700">{i + 1}.</span>
            <div>
              <p className="font-semibold text-[15px]">{it.medication}</p>
              <p className="text-slate-700">{[it.dosage, it.frequency, it.duration && `pendant ${it.duration}`].filter(Boolean).join(" — ")}</p>
              {it.instructions && <p className="text-slate-500 italic">{it.instructions}</p>}
            </div>
          </li>
        ))}
      </ol>
      {rx.notes && <p className="mt-8 text-slate-700">{rx.notes}</p>}
      <div className="mt-16 text-right"><p className="text-slate-500 text-xs">Signature et cachet</p><div className="h-24" /></div>
    </Sheet>
  );
}
