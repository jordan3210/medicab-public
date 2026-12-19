import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const screen = await db.castScreen.findUnique({ where: { slug } });
  if (!screen) return NextResponse.json({ error: "Écran introuvable" }, { status: 404 });
  return NextResponse.json(screen);
}
