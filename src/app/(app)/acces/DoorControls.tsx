"use client";

import { useState } from "react";
import { DoorClosed, DoorOpen, Lock } from "lucide-react";
import { executeDoorAction } from "./actions";

export default function DoorControls({
  initialState,
  roomName,
}: {
  initialState: string;
  roomName: string;
}) {
  const [state, setState] = useState(initialState);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: "OUVRIR" | "VERROUILLER" | "FERMER") {
    setBusy(true);
    setFeedback(null);
    const res = await executeDoorAction(action);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error || "Action refusée." });
    } else {
      if (res.state) setState(res.state);
      setFeedback({ ok: true, text: `Commande « ${action} » exécutée sur ${roomName}.` });
    }
  }

  const badgeCls =
    state === "OUVERTE"
      ? "bg-emerald-100 text-emerald-800"
      : state === "VERROUILLEE"
        ? "bg-rose-100 text-rose-800"
        : "bg-amber-100 text-amber-800";

  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-laiton">Contrôle temps réel</p>
          <h2 className="font-display text-xl font-bold text-encre">{roomName}</h2>
        </div>
        <span className={`badge px-3.5 py-1 text-sm ${badgeCls}`}>
          État : {state === "OUVERTE" ? "Ouverte" : state === "VERROUILLEE" ? "Verrouillée" : "Fermée"}
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void run("OUVRIR")}
          className="btn-primary min-h-14 text-base"
        >
          <DoorOpen size={20} /> Ouvrir la porte
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void run("FERMER")}
          className="btn-secondary min-h-14 text-base"
        >
          <DoorClosed size={20} /> Fermer
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void run("VERROUILLER")}
          className="btn-danger min-h-14 text-base"
        >
          <Lock size={20} /> Verrouiller
        </button>
      </div>

      {feedback && (
        <p className={`mt-4 rounded-xl px-4 py-2.5 text-sm font-medium ${feedback.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
          {feedback.text}
        </p>
      )}
    </div>
  );
}
