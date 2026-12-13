import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getUser, can } from "@/lib/auth";
import { fullBackup } from "@/lib/exporter";
import { BACKUP_DIR } from "@/lib/backups";
import { audit } from "@/lib/audit";

export async function GET(req: Request) {
  const u = await getUser();
  if (!u || !can(u.role, "admin")) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const file = new URL(req.url).searchParams.get("file");
  if (file) {
    const name = path.basename(file);
    const buf = await fs.readFile(path.join(BACKUP_DIR, name)).catch(() => null);
    if (!buf) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${name}"` } });
  }
  const b = await fullBackup();
  await audit("SAUVEGARDE", "Système", null, "Sauvegarde complète téléchargée");
  return new NextResponse(JSON.stringify(b), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="medicab_sauvegarde_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json"` },
  });
}
