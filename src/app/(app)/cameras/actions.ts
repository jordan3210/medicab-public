"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { int, str } from "@/lib/utils";

export async function saveDvrSettings(fd: FormData) {
  await requireUser("admin");
  const dvrHost = str(fd, "dvrHost") ?? "";
  const dvrPort = int(fd, "dvrPort") ?? 80;
  const dvrRtspPort = int(fd, "dvrRtspPort") ?? 554;
  const dvrUser = str(fd, "dvrUser") ?? "";
  const dvrPassword = str(fd, "dvrPassword") ?? "";
  const go2rtcUrl = str(fd, "go2rtcUrl") || "http://localhost:1984";
  const presenceCooldownSec = int(fd, "presenceCooldownSec") ?? 180;
  const presenceQuietThreshold = int(fd, "presenceQuietThreshold") ?? 3;

  const data: Record<string, unknown> = {
    dvrHost,
    dvrPort,
    dvrRtspPort,
    dvrUser,
    go2rtcUrl,
    presenceCooldownSec,
    presenceQuietThreshold,
  };
  if (dvrPassword) data.dvrPassword = dvrPassword;

  await db.settings.update({ where: { id: "default" }, data });
  await audit("MODIFICATION", "DVR Dahua", "default", `Configuration DVR mise à jour (${dvrHost || "mode aperçu"})`);
  revalidatePath("/cameras");
}

export async function updateCameraChannel(fd: FormData) {
  await requireUser("admin");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const zone = str(fd, "zone") ?? "Salle d'attente";
  const streamType = str(fd, "streamType") || "COAX";
  const presenceAlert = fd.get("presenceAlert") === "on";
  if (!id || !name) return;

  await db.cameraConfig.update({
    where: { id },
    data: { name, zone, streamType, presenceAlert },
  });
  await audit("MODIFICATION", "Caméra", id, `${name} (${zone}, ${streamType})`);
  revalidatePath("/cameras");
}

export async function updateCastScreen(slug: string, mode: "MOSAIQUE" | "CAMERA", activeChannel: number) {
  await requireUser("medical");
  await db.castScreen.upsert({
    where: { slug },
    update: { mode, activeChannel },
    create: { slug, name: slug, mode, activeChannel },
  });
  await audit("MODIFICATION", "Cast écran", slug, mode === "MOSAIQUE" ? "Mosaïque 8 caméras" : `Caméra ${activeChannel}`);
  revalidatePath("/cameras");
  revalidatePath(`/cast/${slug}`);
}
