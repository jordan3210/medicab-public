"use client";

import { useState } from "react";
import { Cast, Eye, History, Maximize2, Minimize2, MonitorUp, Play, Radio, ShieldCheck, Tv, Video } from "lucide-react";
import { updateCastScreen } from "./actions";

export type CamItem = {
  id: string;
  channel: number;
  name: string;
  zone: string;
  streamType: string;
  enabled: boolean;
  presenceAlert: boolean;
};

export type ScreenItem = {
  id: string;
  slug: string;
  name: string;
  mode: string;
  activeChannel: number;
};

export default function CamerasClient({
  cameras,
  screens,
  dvrConnected,
  go2rtcUrl,
}: {
  cameras: CamItem[];
  screens: ScreenItem[];
  dvrConnected: boolean;
  go2rtcUrl: string;
}) {
  const [selected, setSelected] = useState<CamItem | null>(null);
  const [tab, setTab] = useState<"live" | "playback" | "cast">("live");
  const [pbChannel, setPbChannel] = useState<number>(1);
  const [pbDate, setPbDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [pbStart, setPbStart] = useState<string>("09:00");
  const [pbEnd, setPbEnd] = useState<string>("10:00");
  const [pbActive, setPbActive] = useState(false);
  const [toast, setToast] = useState<string>("");

  const base = (go2rtcUrl || "http://localhost:1984").replace(/\/$/, "");

  async function triggerPresenceTest(peopleCount: number) {
    const r = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: "PRESENCE",
        targetRole: "MEDECIN",
        peopleCount,
        title: "Présence détectée — Entrée principale (Cam 1)",
        body: peopleCount > 1 ? `${peopleCount} personnes détectées en salle d'attente.` : "Une personne vient d'entrer au cabinet.",
      }),
    });
    const d = await r.json();
    if (d.skipped) {
      setToast(d.reason === "affluence" ? "Mode silence actif : affluence élevée (aucun pop-up envoyé)." : "Anti-spam : cooldown actif.");
    } else {
      setToast("Pop-up de présence envoyé (visible en bas à droite).");
    }
    setTimeout(() => setToast(""), 4000);
  }

  async function handleCast(slug: string, mode: "MOSAIQUE" | "CAMERA", ch: number) {
    await updateCastScreen(slug, mode, ch);
    setToast(mode === "MOSAIQUE" ? `Mosaïque envoyée vers ${slug}` : `Caméra ${ch} envoyée vers ${slug}`);
    setTimeout(() => setToast(""), 3500);
  }

  return (
    <div className="space-y-5">
      {/* Barre d'actions & onglets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#e7e1d6] bg-white p-1">
          {[
            { id: "live", label: "Direct (WebRTC)", icon: Video },
            { id: "playback", label: "Relecture Dahua", icon: History },
            { id: "cast", label: "2ᵉ écran & Cast TV", icon: Cast },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as "live" | "playback" | "cast")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                tab === id ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-brand-50 hover:text-brand-800"
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.open("/ecran-cameras", "medicab_ecran_2", "width=1366,height=820")}
            className="btn-primary btn-sm"
          >
            <MonitorUp size={15} /> Ouvrir sur 2ᵉ écran
          </button>
          <button type="button" onClick={() => void triggerPresenceTest(1)} className="btn-secondary btn-sm">
            <Eye size={15} /> Tester pop-up (1 pers.)
          </button>
          <button type="button" onClick={() => void triggerPresenceTest(5)} className="btn-ghost btn-sm">
            Tester affluence (silence)
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-medium text-brand-800">
          {toast}
        </div>
      )}

      {/* ONGLET DIRECT : Mosaïque Substream -> Clic Mainstream HD */}
      {tab === "live" && (
        <div className="space-y-4">
          {selected ? (
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7e1d6] bg-[#faf7f2] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="badge bg-brand-600 text-white">MAINSTREAM HD · subtype=0</span>
                  <h2 className="font-display text-lg font-semibold text-encre">
                    Caméra {selected.channel} — {selected.name}
                  </h2>
                  <span className="text-xs text-slate-500">({selected.zone} · {selected.streamType})</span>
                </div>
                <button type="button" onClick={() => setSelected(null)} className="btn-secondary btn-sm">
                  <Minimize2 size={15} /> Retour mosaïque (Substream)
                </button>
              </div>
              <div className="relative aspect-video w-full bg-[#0e1e1c]">
                {dvrConnected ? (
                  <iframe
                    src={`${base}/stream.html?src=cam_${selected.channel}_main&mode=webrtc,mse`}
                    className="h-full w-full border-0"
                    allow="autoplay; fullscreen"
                    title={selected.name}
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-white/80">
                    <Radio size={36} className="text-laiton" />
                    <p className="font-display text-xl font-semibold">Flux Mainstream HD prêt — Caméra {selected.channel}</p>
                    <p className="max-w-md text-sm text-white/60">
                      Renseignez l&apos;IP locale du DVR Dahua ci-dessous lors de la session sur place : le flux WebRTC <code className="text-laiton">cam_{selected.channel}_main</code> s&apos;affichera ici en latence &lt; 0,5 s.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cameras.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setSelected(cam)}
                  className="card group overflow-hidden text-left transition-all hover:border-brand-400 hover:shadow-md"
                >
                  <div className="relative aspect-video w-full bg-[#102422]">
                    {dvrConnected ? (
                      <iframe
                        src={`${base}/stream.html?src=cam_${cam.channel}_sub&mode=webrtc,mse`}
                        className="pointer-events-none h-full w-full border-0"
                        title={cam.name}
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-1.5 p-3 text-center">
                        <Video size={24} className="text-laiton/85" />
                        <span className="text-xs font-semibold text-white/80">Substream léger (subtype=1)</span>
                        <span className="text-[0.7rem] text-white/45">Clic → Agrandir en HD</span>
                      </div>
                    )}
                    <span className="absolute left-2.5 top-2.5 rounded-md bg-black/60 px-2 py-0.5 text-[0.7rem] font-semibold text-white backdrop-blur">
                      CH {cam.channel} · {cam.streamType}
                    </span>
                    {cam.presenceAlert && (
                      <span className="absolute right-2.5 top-2.5 rounded-md bg-brand-600/90 px-2 py-0.5 text-[0.68rem] font-semibold text-white">
                        Présence ON
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 rounded-lg bg-white/90 p-1.5 text-encre opacity-0 shadow transition-opacity group-hover:opacity-100">
                      <Maximize2 size={14} />
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-encre">{cam.name}</p>
                      <p className="truncate text-xs text-slate-500">{cam.zone}</p>
                    </div>
                    <span className="text-xs font-semibold text-brand-700">HD →</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ONGLET RELECTURE DAHUA (OPTION A) */}
      {tab === "playback" && (
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="label" htmlFor="pbCam">Caméra</label>
              <select id="pbCam" className="input" value={pbChannel} onChange={(e) => setPbChannel(Number(e.target.value))}>
                {cameras.map((c) => (
                  <option key={c.id} value={c.channel}>CH {c.channel} — {c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="pbDate">Date</label>
              <input id="pbDate" type="date" className="input" value={pbDate} onChange={(e) => setPbDate(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pbStart">De</label>
              <input id="pbStart" type="time" className="input" value={pbStart} onChange={(e) => setPbStart(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pbEnd">À</label>
              <input id="pbEnd" type="time" className="input" value={pbEnd} onChange={(e) => setPbEnd(e.target.value)} />
            </div>
            <button type="button" onClick={() => setPbActive(true)} className="btn-primary">
              <Play size={16} /> Lire depuis le DVR Dahua
            </button>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#102422]">
            {pbActive && dvrConnected ? (
              <iframe
                src={`${base}/stream.html?src=cam_${pbChannel}_main&mode=webrtc,mse`}
                className="h-full w-full border-0"
                title="Relecture Dahua"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-white/80">
                <History size={34} className="text-laiton" />
                <p className="font-display text-lg font-semibold">Relecture directe sur disque DVR Dahua (Option A)</p>
                <p className="max-w-lg text-sm text-white/60">
                  Interrogation locale <code className="text-laiton">cgi-bin/mediaFileFind.cgi</code> + flux RTSP{" "}
                  <code className="text-laiton">cam/playback?channel={pbChannel}&amp;starttime={pbDate}_{pbStart}</code>.
                  Aucun stockage dupliqué, 100 % réseau local.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ONGLET CAST & DOUBLE ÉCRAN */}
      {tab === "cast" && (
        <div className="grid gap-4 md:grid-cols-2">
          {screens.map((sc) => (
            <div key={sc.id} className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <Tv size={20} />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-encre">{sc.name}</h3>
                    <p className="text-xs text-slate-500">URL à ouvrir sur l&apos;écran : <code>/cast/{sc.slug}</code></p>
                  </div>
                </div>
                <a href={`/cast/${sc.slug}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                  Ouvrir
                </a>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCast(sc.slug, "MOSAIQUE", sc.activeChannel)}
                  className={sc.mode === "MOSAIQUE" ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                >
                  Mosaïque 8 caméras
                </button>
                {cameras.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => void handleCast(sc.slug, "CAMERA", c.channel)}
                    className={sc.mode === "CAMERA" && sc.activeChannel === c.channel ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                  >
                    CH {c.channel}
                  </button>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck size={14} className="text-brand-600" />
                Diffusion 100 % LAN — synchronisation automatique sur la TV / 2ᵉ écran.
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
