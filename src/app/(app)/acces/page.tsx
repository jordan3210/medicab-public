import Link from "next/link";
import { ShieldCheck, Video } from "lucide-react";
import { db, getSettings } from "@/lib/db";
import { requireUser, ROLES } from "@/lib/auth";
import DoorControls from "./DoorControls";
import { saveDoorHardware, saveDoorRule } from "./actions";

export const dynamic = "force-dynamic";

export default async function AccesPage() {
  const user = await requireUser();
  const [settings, users, logs] = await Promise.all([
    getSettings(),
    db.user.findMany({
      where: { active: true },
      include: { doorRule: true },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    }),
    db.doorAccessLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-laiton">Contrôle d&apos;accès local · Salle esthétique</p>
          <h1 className="font-display text-2xl font-bold text-encre sm:text-3xl">Porte connectée &amp; Accès par personne</h1>
          <p className="mt-1 text-sm text-slate-600">
            Ouverture, fermeture et verrouillage sécurisés de la {settings.doorName.toLowerCase()}, avec droits individuels et traçabilité.
          </p>
        </div>
        {(user.role === "ADMIN" || user.role === "MEDECIN") && (
          <Link href="/cameras" className="btn-secondary btn-sm">
            <Video size={16} /> Voir caméra porte
          </Link>
        )}
      </div>

      <DoorControls initialState={settings.doorState} roomName={settings.doorName} />

      <div className="grid gap-6 lg:grid-cols-12">
        {user.role === "ADMIN" && (
          <section className="card p-5 lg:col-span-7">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-brand-600" />
              <h2 className="font-display text-lg font-semibold text-encre">Droits d&apos;accès par personne</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Définissez précisément qui peut ouvrir, fermer ou verrouiller la salle esthétique et sur quelles plages horaires.
            </p>
            <div className="mt-4 space-y-3">
              {users.map((u) => {
                const r = u.doorRule;
                return (
                  <form key={u.id} action={saveDoorRule} className="rounded-xl border border-[#ece6dc] bg-[#fdfbf8] p-3.5">
                    <input type="hidden" name="userId" value={u.id} />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-encre">{u.name}</p>
                        <p className="text-xs text-slate-500">{ROLES[u.role as keyof typeof ROLES] ?? u.role} · {u.email}</p>
                      </div>
                      <button type="submit" className="btn-secondary btn-sm">Enregistrer</button>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                      <label className="inline-flex items-center gap-1.5">
                        <input type="checkbox" name="canOpen" defaultChecked={r?.canOpen ?? u.role === "ADMIN"} className="size-4 accent-brand-600" />
                        Ouvrir
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input type="checkbox" name="canUnlock" defaultChecked={r?.canUnlock ?? u.role === "ADMIN"} className="size-4 accent-brand-600" />
                        Fermer
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input type="checkbox" name="canLock" defaultChecked={r?.canLock ?? u.role === "ADMIN"} className="size-4 accent-brand-600" />
                        Verrouiller
                      </label>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <span>Horaires :</span>
                        <input name="startHour" type="number" min={0} max={23} defaultValue={r?.startHour ?? 8} className="input min-h-8 w-16 px-2 py-1 text-center text-xs" />
                        <span>h à</span>
                        <input name="endHour" type="number" min={0} max={23} defaultValue={r?.endHour ?? 20} className="input min-h-8 w-16 px-2 py-1 text-center text-xs" />
                        <span>h</span>
                      </div>
                    </div>
                  </form>
                );
              })}
            </div>

            <form action={saveDoorHardware} className="mt-5 grid gap-3 border-t border-[#f0ebe2] pt-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="doorName">Nom de la salle</label>
                <input id="doorName" name="doorName" className="input" defaultValue={settings.doorName} />
              </div>
              <div>
                <label className="label" htmlFor="doorProvider">Protocole porte</label>
                <select id="doorProvider" name="doorProvider" className="input" defaultValue={settings.doorProvider}>
                  <option value="simulation">Mode aperçu (avant test terrain)</option>
                  <option value="dahua">Contrôleur Dahua (ASI / VTO)</option>
                  <option value="http">Relais HTTP local (Shelly / ESP32)</option>
                  <option value="tuya">Passerelle locale Tuya / Zigbee</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="doorEndpoint">IP / Endpoint local</label>
                <input id="doorEndpoint" name="doorEndpoint" className="input" defaultValue={settings.doorEndpoint} placeholder="ex. http://192.168.1.120" />
              </div>
              <div className="sm:col-span-3">
                <button type="submit" className="btn-primary btn-sm">Sauvegarder le matériel porte</button>
              </div>
            </form>
          </section>
        )}

        <section className={`card p-5 ${user.role === "ADMIN" ? "lg:col-span-5" : "lg:col-span-12"}`}>
          <h2 className="font-display text-lg font-semibold text-encre">Journal des accès</h2>
          <div className="mt-3 divide-y divide-[#f0ebe2]">
            {logs.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">Aucun mouvement enregistré.</p>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-encre">
                      {l.action} · <span className="font-normal text-slate-600">{l.userName}</span>
                    </p>
                    <p className="text-xs text-slate-400">{l.source} — {l.details || l.room}</p>
                  </div>
                  <span className="text-xs tabular text-slate-500">
                    {l.createdAt.toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
