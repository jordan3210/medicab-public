// Point de contrôle public (sans données) : utilisé par Render et par le service de « réveil » qui garde MediCab allumé.
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ ok: true, app: "MediCab", heure: new Date().toISOString() });
}
