import Link from "next/link";
import { AlertTriangle, Bell, BriefcaseMedical, CheckCircle2, Clock, KeyRound, Send, UserCheck, UserPlus, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { markPatientArrived, replyAlert, sendCabinetAlert } from "./actions";

export const dynamic = "force-dynamic";

const CAT_BADGE: Record<string, { label: string; cls: string }> = {
  URGENCE: { label: "Urgence", cls: "bg-rose-100 text-rose-800" },
  NOUVEAU_PATIENT: { label: "Nouveau patient", cls: "bg-brand-100 text-brand-800" },
  DELEGUE_MEDICAL: { label: "Délégué médical", cls: "bg-amber-100 text-amber-800" },
  PRESENCE: { label: "Présence caméra", cls: "bg-emerald-100 text-emerald-800" },
  MESSAGE: { label: "Message", cls: "bg-slate-100 text-slate-700" },
};

export default async function AccueilPage() {
  const user = await requireUser();
  const isDoc = user.role === "ADMIN" || user.role === "MEDECIN";

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [appointments, messages, assistants] = await Promise.all([
    db.appointment.findMany({
      where: { start: { gte: startOfDay, lte: endOfDay }, status: { notIn: ["ANNULE"] } },
      include: { patient: { select: { id: true, firstName: true, lastName: true, phone: true } } },
      orderBy: { start: "asc" },
    }),
    db.internalMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    db.user.findMany({
      where: { role: "SECRETAIRE", active: true },
      select: { id: true, name: true, email: true, lastLoginAt: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const waiting = appointments.filter((a) => a.status === "ARRIVE");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-laiton">
            {isDoc ? "Coordination Médecin ↔ Assistantes" : "Poste d'accueil dédié"}
          </p>
          <h1 className="font-display text-2xl font-bold text-encre sm:text-3xl">Accueil & Communication</h1>
          <p className="mt-1 text-sm text-slate-600">
            Signalez instantanément l&apos;arrivée d&apos;un patient, une urgence ou la présence d&apos;un délégué médical.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/acces" className="btn-secondary btn-sm">
            <KeyRound size={16} /> Porte esthétique
          </Link>
          {user.role === "ADMIN" && (
            <Link href="/parametres" className="btn-secondary btn-sm">
              <Users size={16} /> Gérer les assistantes ({assistants.length})
            </Link>
          )}
        </div>
      </div>

      {/* Boutons d'alertes rapides + Formulaire d'envoi pop-up */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-encre">Envoyer une notification pop-up</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {isDoc
              ? "Envoyé immédiatement en pop-up sur l'écran des assistantes."
              : "Apparaît en pop-up instantané sur l'écran du Dr Ghizlane Bahbah."}
          </p>

          <form action={sendCabinetAlert} className="mt-4 space-y-3.5">
            <div>
              <label className="label" htmlFor="category">Type de notification</label>
              <select id="category" name="category" className="input" defaultValue={isDoc ? "MESSAGE" : "NOUVEAU_PATIENT"}>
                <option value="NOUVEAU_PATIENT">Nouveau patient / Arrivée en salle d&apos;attente</option>
                <option value="URGENCE">Information urgente (pop-up prioritaire)</option>
                <option value="DELEGUE_MEDICAL">Présence d&apos;un délégué médical</option>
                <option value="MESSAGE">Message interne cabinet</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="title">Objet court</label>
              <input
                id="title"
                name="title"
                required
                className="input"
                placeholder={isDoc ? "Ex. Faites entrer la patiente suivante" : "Ex. Délégué laboratoire Avène à l'accueil"}
              />
            </div>
            <div>
              <label className="label" htmlFor="body">Précision (facultatif)</label>
              <textarea
                id="body"
                name="body"
                rows={2}
                className="input min-h-20"
                placeholder="Nom, motif, urgence ou consigne…"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              <Send size={16} /> Envoyer en pop-up
            </button>
          </form>

          {/* Raccourcis 1 clic pour les assistantes */}
          {!isDoc && (
            <div className="mt-4 border-t border-[#f0ebe2] pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Raccourcis 1 clic</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <form action={sendCabinetAlert}>
                  <input type="hidden" name="category" value="DELEGUE_MEDICAL" />
                  <input type="hidden" name="title" value="Délégué médical à l'accueil" />
                  <input type="hidden" name="body" value="Souhaite vous rencontrer brièvement entre deux patients." />
                  <button type="submit" className="btn-secondary btn-sm w-full justify-start">
                    <BriefcaseMedical size={15} className="text-safran" /> Délégué médical
                  </button>
                </form>
                <form action={sendCabinetAlert}>
                  <input type="hidden" name="category" value="URGENCE" />
                  <input type="hidden" name="title" value="Urgence à l'accueil" />
                  <input type="hidden" name="body" value="Merci de venir ou de répondre dès que possible." />
                  <button type="submit" className="btn-danger btn-sm w-full justify-start">
                    <AlertTriangle size={15} /> Urgence accueil
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>

        {/* Salle d'attente & RDV du jour */}
        <section className="card p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-encre">Salle d&apos;attente &amp; arrivées du jour</h2>
              <p className="text-xs text-slate-500">
                {waiting.length} patient(s) en attente · {appointments.length} rendez-vous aujourd&apos;hui
              </p>
            </div>
            <Link href="/patients/nouveau" className="btn-secondary btn-sm">
              <UserPlus size={15} /> Nouveau patient
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#f0ebe2]">
            {appointments.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">Aucun rendez-vous planifié aujourd&apos;hui.</p>
            ) : (
              appointments.map((a) => {
                const arrived = a.status === "ARRIVE";
                const done = a.status === "TERMINE";
                return (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#faf7f2] px-2.5 py-1 text-xs font-semibold tabular text-encre">
                        <Clock size={13} className="text-brand-600" />
                        {a.start.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <div>
                        <p className="font-semibold text-encre">
                          {a.patient.firstName} {a.patient.lastName}
                        </p>
                        <p className="text-xs text-slate-500">{a.type}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {arrived ? (
                        <span className="badge bg-emerald-100 text-emerald-800">
                          <UserCheck size={13} /> En salle d&apos;attente
                        </span>
                      ) : done ? (
                        <span className="badge bg-slate-100 text-slate-600">Terminé</span>
                      ) : (
                        <form action={markPatientArrived.bind(null, a.id)}>
                          <button type="submit" className="btn-primary btn-sm">
                            <Bell size={14} /> Signaler arrivé
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Fil des communications & Assistantes actives */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-8">
          <h2 className="font-display text-lg font-semibold text-encre">Fil des alertes &amp; échanges en direct</h2>
          <div className="mt-4 space-y-3">
            {messages.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">Aucune notification pour le moment.</p>
            ) : (
              messages.map((m) => {
                const badge = CAT_BADGE[m.category] ?? CAT_BADGE.MESSAGE;
                return (
                  <div key={m.id} className="rounded-xl border border-[#ece6dc] bg-[#fdfbf8] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`badge ${badge.cls}`}>{badge.label}</span>
                        <span className="text-xs font-medium text-slate-500">{m.senderName}</span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {m.createdAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-encre">{m.title}</p>
                    {m.body && <p className="mt-0.5 text-sm text-slate-600">{m.body}</p>}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      {m.quickReply ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                          <CheckCircle2 size={14} /> Réponse ({m.acknowledgedBy}) : {m.quickReply}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {(m.category === "DELEGUE_MEDICAL"
                            ? ["Recevoir entre 2 patients", "Laisser sa carte", "Pas disponible"]
                            : ["Faites entrer", "Dans 5 minutes", "Vu ✓"]
                          ).map((rep) => (
                            <form key={rep} action={replyAlert.bind(null, m.id, rep)}>
                              <button type="submit" className="btn-secondary btn-sm text-xs">
                                {rep}
                              </button>
                            </form>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="card p-5 lg:col-span-4">
          <h2 className="font-display text-lg font-semibold text-encre">Équipe d&apos;accueil (1–2 assistantes)</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Chaque assistante dispose de son propre compte (sans accès aux dossiers médicaux confidentiels).
          </p>
          <ul className="mt-4 space-y-2.5">
            {assistants.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl border border-[#ece6dc] bg-[#fdfbf8] p-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 font-display font-semibold text-brand-800">
                  {a.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-encre">{a.name}</p>
                  <p className="truncate text-xs text-slate-500">{a.email}</p>
                </div>
              </li>
            ))}
            {assistants.length === 0 && (
              <li className="text-sm text-slate-400">Aucune assistante configurée.</li>
            )}
          </ul>
          {user.role === "ADMIN" && (
            <Link href="/parametres" className="btn-secondary btn-sm mt-4 w-full">
              Ajouter / modifier une assistante
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
