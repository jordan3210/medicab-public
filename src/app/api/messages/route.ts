import { NextResponse } from "next/server";
import { db, getSettings } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const isDoc = user.role === "ADMIN" || user.role === "MEDECIN";
  const targets = isDoc ? ["MEDECIN", "TOUS"] : ["ASSISTANTE", "TOUS"];

  const [unread, recent] = await Promise.all([
    db.internalMessage.findMany({
      where: {
        targetRole: { in: targets },
        readAt: null,
        NOT: { senderId: user.uid },
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      take: 10,
    }),
    db.internalMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return NextResponse.json({
    unread,
    recent,
    role: user.role,
    userName: user.name,
  });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const category = String(body.category || "MESSAGE");
  const title = String(body.title || "").trim();
  const text = String(body.body || "").trim();
  if (!title) return NextResponse.json({ error: "Titre requis" }, { status: 400 });

  const isDoc = user.role === "ADMIN" || user.role === "MEDECIN";
  const targetRole = String(body.targetRole || (isDoc ? "ASSISTANTE" : "MEDECIN"));
  const priority =
    category === "URGENCE"
      ? "URGENTE"
      : category === "DELEGUE_MEDICAL" || category === "NOUVEAU_PATIENT"
        ? "HAUTE"
        : String(body.priority || "NORMALE");

  // Anti-spam pour détection de présence : silence si affluence >= seuil ou cooldown actif
  if (category === "PRESENCE") {
    const settings = await getSettings();
    const peopleCount = Number(body.peopleCount ?? 1);
    if (peopleCount >= settings.presenceQuietThreshold) {
      return NextResponse.json({ skipped: true, reason: "affluence" });
    }
    const since = new Date(Date.now() - settings.presenceCooldownSec * 1000);
    const recentPresence = await db.internalMessage.findFirst({
      where: { category: "PRESENCE", createdAt: { gte: since } },
    });
    if (recentPresence) {
      return NextResponse.json({ skipped: true, reason: "cooldown" });
    }
  }

  const msg = await db.internalMessage.create({
    data: {
      senderId: user.uid,
      senderName: user.name,
      senderRole: user.role,
      targetRole,
      category,
      priority,
      title,
      body: text,
    },
  });

  await audit("CREATION", "Alerte interne", msg.id, `[${category}] ${title}`);
  return NextResponse.json({ message: msg });
}

export async function PATCH(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  const quickReply = body.quickReply ? String(body.quickReply).trim() : null;
  if (!id) return NextResponse.json({ error: "ID requis" }, { status: 400 });

  const existing = await db.internalMessage.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const updated = await db.internalMessage.update({
    where: { id },
    data: {
      readAt: new Date(),
      acknowledgedBy: user.name,
      quickReply: quickReply ?? existing.quickReply,
    },
  });

  // Si réponse rapide du médecin vers l'assistante (ou inversement), on notifie l'expéditeur
  if (quickReply && existing.senderId && existing.senderId !== user.uid) {
    const replyTarget = existing.senderRole === "SECRETAIRE" ? "ASSISTANTE" : "MEDECIN";
    await db.internalMessage.create({
      data: {
        senderId: user.uid,
        senderName: user.name,
        senderRole: user.role,
        targetRole: replyTarget,
        category: "MESSAGE",
        priority: "HAUTE",
        title: `Réponse : ${quickReply}`,
        body: `Suite à « ${existing.title} »`,
      },
    });
  }

  return NextResponse.json({ message: updated });
}
