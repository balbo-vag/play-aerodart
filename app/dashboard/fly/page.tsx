"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";
import { useAeroFlyBridge } from "@/hooks/useAeroFlyBridge";

export default function AeroFlyPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) {
        router.push("/login");
        return;
      }
      setUserId(session.user.id);
    });
  }, [router]);

  const { isConnected } = useAeroFlyBridge({
    userId,
    enabled: true,
    onDartHit: (seg, mult, evt) => {
      setLog((prev) => [
        `${new Date(evt.timestamp).toLocaleTimeString("de-DE")} → Erkannt: ${evt.label || `${mult}x${seg}`}`,
        ...prev.slice(0, 9),
      ]);
    },
  });

  // Simuliert einen Dart-Treffer (zum Testen ohne Kameras)
  const sendTestDart = async (segment: number, multiplier: 1 | 2 | 3, label: string) => {
    if (!userId) return;
    const ch = supabase.channel(`aerofly-live:${userId}`);
    await ch.send({
      type: "broadcast",
      event: "aerofly_event",
      payload: {
        type: "DART_HIT",
        segment,
        multiplier,
        label,
        timestamp: Date.now(),
      },
    });
  };

  return (
    <div className="relative min-h-screen bg-[#02030a] pb-16 font-sans text-slate-100 lg:pl-64">
      <Sidebar />

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-10">
        <div className="flex items-center justify-between border-b border-white/10 pb-5">
          <div>
            <Link href="/dashboard" className="font-mono text-xs text-slate-400 hover:text-cyan-300">
              ← Zurück zum Dashboard
            </Link>
            <h1 className="mt-2 font-mono text-3xl font-black text-amber-300">
              AEROFLY ⚡ AUTOSCORING
            </h1>
            <p className="font-mono text-xs text-slate-400">
              Verbinde deine AeroFLY Desktop-App für automatische Kamera-Erkennung im Match
            </p>
          </div>

          <div
            className={`rounded-full border px-4 py-1.5 font-mono text-xs font-bold ${
              isConnected
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/15 text-rose-300"
            }`}
          >
            {isConnected ? "● Bridge Bereit" : "○ Verbinde..."}
          </div>
        </div>

        {/* Kopplungs-ID für die Tauri-App */}
        <section className="rounded-3xl border border-white/10 bg-[#070b14] p-6 space-y-3">
          <h2 className="font-mono text-sm font-bold uppercase text-cyan-300">
            1. Kopplungs-ID für deine AeroFLY Desktop-App
          </h2>
          <p className="text-xs text-slate-400">
            Trage diese ID in deiner AeroFLY Tauri-App ein, damit erkannte Darts direkt in dein laufendes Match gesendet werden.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={userId || "Lade..."}
              className="flex-1 rounded-xl border border-white/10 bg-black/50 px-4 py-2.5 font-mono text-xs text-cyan-300"
            />
            <button
              type="button"
              onClick={() => {
                if (!userId) return;
                navigator.clipboard.writeText(userId);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="cursor-pointer rounded-xl bg-amber-400 px-5 py-2.5 font-mono text-xs font-black text-black hover:bg-amber-300"
            >
              {copied ? "✓ Kopiert" : "ID kopieren"}
            </button>
          </div>
        </section>

        {/* Live-Test */}
        <section className="rounded-3xl border border-white/10 bg-[#070b14] p-6 space-y-4">
          <h2 className="font-mono text-sm font-bold uppercase text-cyan-300">
            2. Live-Test (Signal simulieren)
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => sendTestDart(20, 3, "T20")}
              className="cursor-pointer rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 font-mono text-xs font-bold text-amber-300 hover:bg-amber-500/25"
            >
              Test: T20 (60)
            </button>
            <button
              onClick={() => sendTestDart(7, 1, "S7")}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 font-mono text-xs font-bold text-white hover:border-cyan-400"
            >
              Test: S7 (7)
            </button>
            <button
              onClick={() => sendTestDart(50, 1, "BULL")}
              className="cursor-pointer rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 font-mono text-xs font-bold text-cyan-300 hover:bg-cyan-500/25"
            >
              Test: Bull (50)
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-4 font-mono text-xs space-y-1 min-h-[110px]">
            <div className="text-[10px] uppercase text-slate-500 mb-2">Empfangene AeroFLY-Signale:</div>
            {log.length === 0 ? (
              <div className="text-slate-600 italic">Noch keine Signale empfangen...</div>
            ) : (
              log.map((entry, idx) => (
                <div key={idx} className="text-emerald-300">
                  {entry}
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}