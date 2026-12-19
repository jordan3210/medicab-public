import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildGo2RtcYaml } from "@/lib/dahua";
import CamerasClient from "./CamerasClient";
import { saveDvrSettings, updateCameraChannel } from "./actions";

export const dynamic = "force-dynamic";

export default async function CamerasPage() {
  const user = await requireUser("medical");
  const [settings, cameras, screens] = await Promise.all([
    getSettings(),
    db.cameraConfig.findMany({ orderBy: { channel: "asc" } }),
    db.castScreen.findMany({ orderBy: { name: "asc" } }),
  ]);

  const dvrConnected = Boolean(settings.dvrHost && settings.dvrHost.trim().length > 0);
  const go2rtcSnippet = buildGo2RtcYaml(settings, cameras.map((c) => c.channel));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-laiton">Vidéosurveillance locale · Dahua 8 canaux</p>
          <h1 className="font-display text-2xl font-bold text-encre sm:text-3xl">Caméras, Relecture &amp; Cast</h1>
          <p className="mt-1 text-sm text-slate-600">
            Mosaïque légère en substream WebRTC, agrandissement HD au clic, relecture directe DVR et diffusion double écran / TV.
          </p>
        </div>
        <span className={`badge ${dvrConnected ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
          {dvrConnected ? `DVR connecté : ${settings.dvrHost}` : "Mode aperçu (IP DVR à renseigner sur place)"}
        </span>
      </div>

      <CamerasClient
        cameras={cameras}
        screens={screens}
        dvrConnected={dvrConnected}
        go2rtcUrl={settings.go2rtcUrl}
      />

      {user.role === "ADMIN" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="card p-5 lg:col-span-6">
            <h2 className="font-display text-lg font-semibold text-encre">Configuration DVR Dahua &amp; Passerelle go2rtc</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Identifiants stockés uniquement côté serveur local. Jamais exposés au navigateur.
            </p>
            <form action={saveDvrSettings} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="dvrHost">IP locale du DVR Dahua</label>
                <input id="dvrHost" name="dvrHost" className="input" defaultValue={settings.dvrHost} placeholder="ex. 192.168.1.108" />
              </div>
              <div>
                <label className="label" htmlFor="go2rtcUrl">URL passerelle go2rtc</label>
                <input id="go2rtcUrl" name="go2rtcUrl" className="input" defaultValue={settings.go2rtcUrl} placeholder="http://localhost:1984" />
              </div>
              <div>
                <label className="label" htmlFor="dvrUser">Utilisateur DVR dédié</label>
                <input id="dvrUser" name="dvrUser" className="input" defaultValue={settings.dvrUser} placeholder="medicab_cam" />
              </div>
              <div>
                <label className="label" htmlFor="dvrPassword">Mot de passe DVR</label>
                <input id="dvrPassword" name="dvrPassword" type="password" className="input" placeholder="Laisser vide pour conserver" />
              </div>
              <div>
                <label className="label" htmlFor="dvrPort">Port HTTP CGI</label>
                <input id="dvrPort" name="dvrPort" type="number" className="input" defaultValue={settings.dvrPort} />
              </div>
              <div>
                <label className="label" htmlFor="dvrRtspPort">Port RTSP</label>
                <input id="dvrRtspPort" name="dvrRtspPort" type="number" className="input" defaultValue={settings.dvrRtspPort} />
              </div>
              <div>
                <label className="label" htmlFor="presenceCooldownSec">Cooldown présence (sec)</label>
                <input id="presenceCooldownSec" name="presenceCooldownSec" type="number" className="input" defaultValue={settings.presenceCooldownSec} />
              </div>
              <div>
                <label className="label" htmlFor="presenceQuietThreshold">Silence si affluence ≥ (pers.)</label>
                <input id="presenceQuietThreshold" name="presenceQuietThreshold" type="number" className="input" defaultValue={settings.presenceQuietThreshold} />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="btn-primary">Enregistrer la configuration DVR</button>
              </div>
            </form>
          </section>

          <section className="card p-5 lg:col-span-6">
            <h2 className="font-display text-lg font-semibold text-encre">Nommage des 8 canaux &amp; alertes présence</h2>
            <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
              {cameras.map((cam) => (
                <form key={cam.id} action={updateCameraChannel} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-[#ece6dc] bg-[#fdfbf8] p-2.5">
                  <input type="hidden" name="id" value={cam.id} />
                  <span className="col-span-1 text-center text-xs font-bold text-brand-700">#{cam.channel}</span>
                  <input name="name" defaultValue={cam.name} className="input col-span-4 min-h-9 py-1 text-sm" />
                  <input name="zone" defaultValue={cam.zone} className="input col-span-3 min-h-9 py-1 text-sm" />
                  <select name="streamType" defaultValue={cam.streamType} className="input col-span-2 min-h-9 px-2 py-1 text-xs">
                    <option value="COAX">Coax</option>
                    <option value="IP">IP</option>
                  </select>
                  <label className="col-span-1 flex items-center justify-center" title="Pop-up présence">
                    <input type="checkbox" name="presenceAlert" defaultChecked={cam.presenceAlert} className="size-4 accent-brand-600" />
                  </label>
                  <button type="submit" className="btn-secondary btn-sm col-span-1 px-2 text-xs">OK</button>
                </form>
              ))}
            </div>
            <details className="mt-3 text-xs text-slate-500">
              <summary className="cursor-pointer font-semibold text-brand-700">Voir la configuration go2rtc.yaml générée</summary>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-nuit p-3 text-[0.72rem] text-white/85">{go2rtcSnippet}</pre>
            </details>
          </section>
        </div>
      )}
    </div>
  );
}
