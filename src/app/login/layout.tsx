import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Base toute neuve (aucun compte) : on propose de créer le compte du médecin. */
export default async function LoginLayout({ children }: { children: React.ReactNode }) {
  if ((await db.user.count()) === 0) redirect("/premier-acces");
  return children;
}
