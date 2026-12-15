import { NextResponse } from "next/server";
import { getUser, can } from "@/lib/auth";
import { fullBackup } from "@/lib/exporter";
import { readBackup } from "@/lib/backups";
import { audit } from "@/lib/audit";

export async function GET(req: Request) {
  const u = await getUser();
  if (!u || !can(u.role, "admin")) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const file = new URL(req.url).searchParams.get("file");
  if (file) {
    const name = file.replace(/[^\w.-]/g, "");
    const data = await readBackup(name);
    if (!data) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    return new NextResponse(data, { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${name}"` } });
  }
  const b = await fullBackup();
  await audit("SAUVEGARDE", "Système", null, "Sauvegarde complète téléchargée");
  return new NextResponse(JSON.stringify(b), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="medicab_sauvegarde_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json"` },
  });
}
