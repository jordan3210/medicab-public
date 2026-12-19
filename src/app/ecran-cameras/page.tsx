import { db, getSettings } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import Logo from "@/components/Logo";
import CamerasClient from "@/app/(app)/cameras/CamerasClient";

export const dynamic = "force-dynamic";

export default async function EcranCamerasPage() {
  await requireUser("medical");
  const [settings, cameras, screens] = await Promise.all([
    getSettings(),
    db.cameraConfig.findMany({ orderBy: { channel: "asc" } }),
    db.castScreen.findMany({ orderBy: { name: "asc" } }),
  ]);
  const dvrConnected = Boolean(settings.dvrHost && settings.dvrHost.trim().length > 0);

  return (
    <div className="min-h-screen bg-[#0c1d1b] p-4 text-white sm:p-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <Logo size={36} />
          <div>
            <p className="font-display text-lg font-semibold leading-tight">{settings.cabinetName}</p>
            <p className="text-xs text-white/60">2ᵉ écran de consultation — 8 caméras Dahua (Substream → Mainstream HD)</p>
          </div>
        </div>
        <span className="badge bg-white/10 text-laiton">
          {dvrConnected ? `DVR ${settings.dvrHost}` : "Mode aperçu LAN"}
        </span>
      </header>
      <div className="text-encre">
        <CamerasClient
          cameras={cameras}
          screens={screens}
          dvrConnected={dvrConnected}
          go2rtcUrl={settings.go2rtcUrl}
        />
      </div>
    </div>
  );
}
