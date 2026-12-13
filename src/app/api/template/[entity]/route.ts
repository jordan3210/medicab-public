import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { PATIENT_COLS, PRODUCT_COLS, toXlsx } from "@/lib/exporter";

const SAMPLES: Record<string, { cols: typeof PATIENT_COLS; row: Record<string, unknown> }> = {
  patients: { cols: PATIENT_COLS.filter((c) => c.header !== "Créé le"), row: { lastName: "ALAOUI", firstName: "Sara", gender: "F", birthDate: "1990-05-14", phone: "0612345678", city: "Casablanca", insurance: "CNSS" } },
  stock: { cols: PRODUCT_COLS, row: { name: "Gants nitrile (boîte 100)", category: "Consommable", unit: "boîte", quantity: 10, minQuantity: 3, unitCost: 50, supplier: "Fournisseur X" } },
};

export async function GET(_: Request, { params }: { params: Promise<{ entity: string }> }) {
  if (!(await getUser())) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { entity } = await params;
  const s = SAMPLES[entity];
  if (!s) return NextResponse.json({ error: "Inconnu" }, { status: 404 });
  const buf = await toXlsx(`Modèle ${entity}`, s.cols, [s.row]);
  return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="modele_${entity}.xlsx"` } });
}
