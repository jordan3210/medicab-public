import { db, getSettings } from "@/lib/db";
import Logo from "@/components/Logo";
import CastViewer from "./CastViewer";

export const dynamic = "force-dynamic";

export default async function CastScreenPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, screen, cameras] = await Promise.all([
    getSettings(),
    db.castScreen.findUnique({ where: { slug } }),
    db.cameraConfig.findMany({ orderBy: { channel: "asc" } }),
  ]);

  const dvrConnected = Boolean(settings.dvrHost && settings.dvrHost.trim().length > 0);

  return (
    <div className="min-h-screen bg-[#0a1917] p-4 text-white">
      <header className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo size={30} />
          <span className="font-display text-base font-semibold">{settings.cabinetName}</span>
          <span className="text-xs text-white/50">· {screen?.name ?? slug}</span>
        </div>
        <span className="badge bg-white/10 text-laiton">Cast LAN</span>
      </header>
      <CastViewer
        slug={slug}
        initialMode={screen?.mode ?? "MOSAIQUE"}
        initialChannel={screen?.activeChannel ?? 1}
        cameras={cameras}
        dvrConnected={dvrConnected}
        go2rtcUrl={settings.go2rtcUrl}
      />
    </div>
  );
}
