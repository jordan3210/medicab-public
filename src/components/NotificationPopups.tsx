"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AlertTriangle, Bell, BriefcaseMedical, Check, Eye, KeyRound, UserPlus, Volume2, VolumeX, X } from "lucide-react";

type Msg = {
  id: string;
  senderName: string;
  senderRole: string;
  category: string;
  priority: string;
  title: string;
  body: string;
  createdAt: string;
};

const QUICK_REPLIES: Record<string, string[]> = {
  NOUVEAU_PATIENT: ["Faites entrer", "Dans 5 minutes", "Patienter 10 min"],
  URGENCE: ["J'arrive tout de suite", "Faites entrer en priorité", "Appelez-moi"],
  DELEGUE_MEDICAL: ["Recevoir entre 2 patients", "Laisser sa carte", "Pas disponible aujourd'hui"],
  PRESENCE: ["Vu ✓"],
  MESSAGE: ["Vu ✓", "D'accord", "En soin esthétique"],
};

const STYLE: Record<string, { border: string; badge: string; label: string; icon: typeof Bell }> = {
  URGENCE: { border: "border-l-4 border-l-grenade bg-[#fff8f9]", badge: "bg-rose-100 text-rose-800", label: "Urgence", icon: AlertTriangle },
  NOUVEAU_PATIENT: { border: "border-l-4 border-l-brand-600 bg-white", badge: "bg-brand-100 text-brand-800", label: "Nouveau patient", icon: UserPlus },
  DELEGUE_MEDICAL: { border: "border-l-4 border-l-safran bg-[#fffdf8]", badge: "bg-amber-100 text-amber-800", label: "Délégué médical", icon: BriefcaseMedical },
  PRESENCE: { border: "border-l-4 border-l-menthe bg-white", badge: "bg-emerald-100 text-emerald-800", label: "Présence détectée", icon: Eye },
  MESSAGE: { border: "border-l-4 border-l-laiton bg-white", badge: "bg-amber-50 text-amber-900", label: "Message cabinet", icon: Bell },
};

export default function NotificationPopups({ userRole }: { userRole: string }) {
  const [items, setItems] = useState<Msg[]>([]);
  const [quietPresence, setQuietPresence] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/messages", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setItems(Array.isArray(d.unread) ? d.unread : []);
    } catch {
      // Réseau indisponible ponctuellement
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 4500);
    return () => clearInterval(t);
  }, [load]);

  async function ack(id: string, quickReply?: string) {
    setDismissed((prev) => new Set(prev).add(id));
    await fetch("/api/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, quickReply }),
    }).catch(() => {});
    setItems((prev) => prev.filter((m) => m.id !== id));
  }

  const visible = items
    .filter((m) => !dismissed.has(m.id))
    .filter((m) => !(quietPresence && m.category === "PRESENCE"))
    .slice(0, 3);

  const isDoc = userRole === "ADMIN" || userRole === "MEDECIN";

  return (
    <div className="no-print pointer-events-none fixed right-4 bottom-20 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3 lg:bottom-5">
      {isDoc && (
        <div className="pointer-events-auto flex justify-end">
          <button
            type="button"
            onClick={() => setQuietPresence((q) => !q)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e1d6] bg-white/95 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm backdrop-blur hover:border-brand-300 hover:text-brand-800"
            title="Mettre en sourdine les pop-ups de présence caméra en cas d'affluence"
          >
            {quietPresence ? <VolumeX size={13} className="text-safran" /> : <Volume2 size={13} className="text-brand-600" />}
            {quietPresence ? "Présence en sourdine" : "Alertes présence actives"}
          </button>
        </div>
      )}

      {visible.map((m) => {
        const s = STYLE[m.category] ?? STYLE.MESSAGE;
        const Icon = s.icon;
        const replies = QUICK_REPLIES[m.category] ?? QUICK_REPLIES.MESSAGE;
        return (
          <div
            key={m.id}
            role={m.category === "URGENCE" ? "alert" : "status"}
            className={`pointer-events-auto rounded-2xl border border-[#e7e1d6] p-4 shadow-xl transition-all ${s.border}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`badge ${s.badge}`}>
                  <Icon size={13} />
                  {s.label}
                </span>
                <span className="text-xs text-slate-400">
                  {new Date(m.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void ack(m.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Fermer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="mt-2 font-display text-[0.98rem] font-semibold text-encre">{m.title}</p>
            {m.body && <p className="mt-0.5 text-sm text-slate-600">{m.body}</p>}
            <p className="mt-1 text-xs text-slate-400">De : {m.senderName}</p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {replies.map((rep) => (
                <button
                  key={rep}
                  type="button"
                  onClick={() => void ack(m.id, rep)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ded6c8] bg-white px-2.5 py-1 text-xs font-semibold text-encre hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
                >
                  <Check size={12} /> {rep}
                </button>
              ))}
              {isDoc && (m.category === "PRESENCE" || m.category === "NOUVEAU_PATIENT") && (
                <>
                  <Link
                    href="/cameras"
                    onClick={() => void ack(m.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    <Eye size={12} /> Caméras
                  </Link>
                  <Link
                    href="/acces"
                    onClick={() => void ack(m.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-nuit px-2.5 py-1 text-xs font-semibold text-white hover:bg-nuit-2"
                  >
                    <KeyRound size={12} /> Porte
                  </Link>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
