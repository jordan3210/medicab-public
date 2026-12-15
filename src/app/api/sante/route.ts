// Point de contrôle public (sans données) : vérifie que le site et la base répondent.
// « env » vaut la variable MEDICAB_ENV (ex. « test » sur les versions d'essai) pour savoir quelle base est utilisée.
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET() {
  let base = false;
  try {
    await db.$queryRaw`SELECT 1`;
    base = true;
  } catch {}
  return Response.json(
    { ok: base, app: "MediCab", env: process.env.MEDICAB_ENV ?? null, heure: new Date().toISOString(), heureLocale: new Date().toLocaleString("fr-FR"), fuseau: Intl.DateTimeFormat().resolvedOptions().timeZone },
    { status: base ? 200 : 503 },
  );
}
