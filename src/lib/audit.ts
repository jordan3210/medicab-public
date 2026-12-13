import { db } from "./db";
import { getUser } from "./auth";

export async function audit(action: string, entity: string, entityId?: string | null, details?: unknown) {
  try {
    const u = await getUser();
    await db.auditLog.create({
      data: {
        userId: u?.uid ?? null,
        userName: u?.name ?? "Système",
        action,
        entity,
        entityId: entityId ?? null,
        details: details == null ? null : typeof details === "string" ? details : JSON.stringify(details),
      },
    });
  } catch (e) {
    console.error("audit failed", e);
  }
}
