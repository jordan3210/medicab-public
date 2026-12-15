import { NextResponse } from "next/server";
import { getUser, can } from "@/lib/auth";
import { SPECS, MEDICAL_PATIENT_HEADERS, toCsv, toXlsx } from "@/lib/exporter";
import { audit } from "@/lib/audit";

export async function GET(req: Request, { params }: { params: Promise<{ entity: string }> }) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { entity } = await params;
  const spec = SPECS[entity];
  if (!spec) return NextResponse.json({ error: "Type inconnu" }, { status: 404 });
  const medicalOnly = ["consultations", "ordonnances", "historique"];
  if ((medicalOnly.includes(entity) && !can(u.role, "medical"))) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  // Secrétaire : export des patients sans les colonnes médicales
  const cols = entity === "patients" && !can(u.role, "medical") ? spec.cols.filter((c) => !MEDICAL_PATIENT_HEADERS.has(c.header)) : spec.cols;
  const p = new URL(req.url).searchParams;
  const format = p.get("format") ?? "xlsx";
  const rows = await spec.load(p);
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `${entity}_${stamp}`;
  await audit("EXPORT", spec.title, null, `${rows.length} lignes (${format})`);
  if (format === "csv") return new NextResponse(toCsv(cols, rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` } });
  if (format === "json") return new NextResponse(JSON.stringify(cols === spec.cols ? rows : rows.map((r) => Object.fromEntries(cols.map((c) => [c.header, c.get(r)]))), null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${name}.json"` } });
  const buf = await toXlsx(spec.title, cols, rows);
  return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${name}.xlsx"` } });
}
