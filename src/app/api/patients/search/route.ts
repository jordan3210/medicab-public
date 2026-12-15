import { NextResponse } from "next/server";
import { db, like } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET(req: Request) {
  if (!(await getUser())) return NextResponse.json([], { status: 401 });
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 1) return NextResponse.json([]);
  const words = q.split(/\s+/);
  const rows = await db.patient.findMany({
    where: { archived: false, AND: words.map((w) => ({ OR: [{ firstName: like(w) }, { lastName: like(w) }, { phone: like(w) }, { fileNumber: like(w) }] })) },
    take: 10, orderBy: { lastName: "asc" },
    select: { id: true, firstName: true, lastName: true, fileNumber: true, phone: true },
  });
  return NextResponse.json(rows);
}
