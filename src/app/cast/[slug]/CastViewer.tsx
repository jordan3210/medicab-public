"use client";

import { useEffect, useState } from "react";
import { Radio, Video } from "lucide-react";

type Cam = { id: string; channel: number; name: string; zone: string };

export default function CastViewer({
  slug,
  initialMode,
  initialChannel,
  cameras,
  dvrConnected,
  go2rtcUrl,
}: {
  slug: string;
  initialMode: string;
  initialChannel: number;
  cameras: Cam[];
  dvrConnected: boolean;
  go2rtcUrl: string;
}) {
  const [mode, setMode] = useState(initialMode);
  const [channel, setChannel] = useState(initialChannel);
  const base = (go2rtcUrl || "http://localhost:1984").replace(/\/$/, "");

  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const r = await fetch(`/api/cast/${encodeURIComponent(slug)}`, { cache: "no-store" });
        if (!r.ok) return;
        const d = await r.json();
        if (d.mode) setMode(d.mode);
        if (d.activeChannel) setChannel(d.activeChannel);
      } catch {
        // Ignore transient network drops
      }
    }, 3000);
    return () => clearInterval(t);
  }, [slug]);

  if (mode === "CAMERA") {
    const cam = cameras.find((c) => c.channel === channel) ?? cameras[0];
    return (
      <div className="relative h-[calc(100vh-5rem)] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0d1f1d]">
        {dvrConnected && cam ? (
          <iframe
            src={`${base}/stream.html?src=cam_${cam.channel}_main&mode=webrtc,mse`}
            className="h-full w-full border-0"
            allow="autoplay; fullscreen"
            title={cam.name}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-white/80">
            <Radio size={40} className="text-laiton" />
            <p className="font-display text-2xl font-semibold">
              Cast HD actif — CH {cam?.channel ?? channel} ({cam?.name ?? "Caméra"})
            </p>
            <p className="text-sm text-white/55">Connecté à MediCab LAN · bascule instantanée depuis l&apos;écran du médecin.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid h-[calc(100vh-5rem)] grid-cols-2 gap-3 lg:grid-cols-4">
      {cameras.map((cam) => (
        <div key={cam.id} className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0d1f1d]">
          {dvrConnected ? (
            <iframe
              src={`${base}/stream.html?src=cam_${cam.channel}_sub&mode=webrtc,mse`}
              className="h-full w-full border-0"
              title={cam.name}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1 p-3 text-center text-white/75">
              <Video size={22} className="text-laiton" />
              <p className="text-sm font-semibold">CH {cam.channel} — {cam.name}</p>
              <p className="text-xs text-white/45">{cam.zone} · Substream</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
