/** Utilitaires DVR Dahua & passerelle locale go2rtc (100 % LAN) */

export type DvrParams = {
  dvrHost: string;
  dvrPort: number;
  dvrRtspPort: number;
  dvrUser: string;
  dvrPassword: string;
  go2rtcUrl: string;
};

export function dahuaRtspUrl(dvr: DvrParams, channel: number, quality: "sub" | "main") {
  if (!dvr.dvrHost) return "";
  const auth = dvr.dvrUser ? `${encodeURIComponent(dvr.dvrUser)}:${encodeURIComponent(dvr.dvrPassword)}@` : "";
  const subtype = quality === "main" ? 0 : 1;
  return `rtsp://${auth}${dvr.dvrHost}:${dvr.dvrRtspPort || 554}/cam/realmonitor?channel=${channel}&subtype=${subtype}`;
}

export function dahuaPlaybackRtspUrl(dvr: DvrParams, channel: number, startIso: string, endIso: string) {
  if (!dvr.dvrHost) return "";
  const fmt = (iso: string) => iso.replace(/[-:]/g, "_").replace("T", "_").slice(0, 19);
  const auth = dvr.dvrUser ? `${encodeURIComponent(dvr.dvrUser)}:${encodeURIComponent(dvr.dvrPassword)}@` : "";
  return `rtsp://${auth}${dvr.dvrHost}:${dvr.dvrRtspPort || 554}/cam/playback?channel=${channel}&starttime=${fmt(startIso)}&endtime=${fmt(endIso)}`;
}

export function go2rtcStreamEmbed(go2rtcUrl: string, streamName: string) {
  const base = (go2rtcUrl || "http://localhost:1984").replace(/\/$/, "");
  return `${base}/stream.html?src=${encodeURIComponent(streamName)}&mode=webrtc,mse`;
}

export function buildGo2RtcYaml(dvr: DvrParams, channels: number[]) {
  const lines = ["api:", "  listen: \":1984\"", "  origin: \"*\"", "", "streams:"];
  for (const ch of channels) {
    const sub = dahuaRtspUrl(dvr, ch, "sub") || `rtsp://user:pass@192.168.1.108:554/cam/realmonitor?channel=${ch}&subtype=1`;
    const main = dahuaRtspUrl(dvr, ch, "main") || `rtsp://user:pass@192.168.1.108:554/cam/realmonitor?channel=${ch}&subtype=0`;
    lines.push(`  cam_${ch}_sub: ${sub}`);
    lines.push(`  cam_${ch}_main: ${main}`);
  }
  return lines.join("\n");
}
