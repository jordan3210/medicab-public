import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Logo from "@/components/Logo";
import Zellige from "@/components/Zellige";
import Form from "./Form";

export const dynamic = "force-dynamic";

export default async function PremierAcces() {
  if ((await db.user.count()) > 0) redirect("/login");
  return (
    <div className="relative min-h-screen overflow-hidden bg-nuit px-5 py-10 text-white">
      <Zellige className="absolute inset-0" opacity={0.08} size={64} />
      <div className="relative mx-auto max-w-md">
        <div className="flex items-center gap-3">
          <Logo size={40} />
          <span className="font-display text-xl font-semibold">MediCab</span>
        </div>
        <h1 className="mt-10 font-display text-[2.4rem] font-semibold leading-tight">Créez votre compte</h1>
        <p className="mt-2 text-white/75">C&apos;est la première ouverture de MediCab. Ce compte sera l&apos;administrateur du cabinet.</p>
        <div className="mt-8 rounded-2xl bg-white p-6 text-encre shadow-xl">
          <Form />
        </div>
      </div>
    </div>
  );
}
