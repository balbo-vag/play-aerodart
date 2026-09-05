"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function SetupPage() {
  const router = useRouter();
  const [cameras, setCameras] = useState<number>(1);

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans p-6 pb-28">
      <header className="flex items-center justify-between pb-6 border-b border-rose-950/40">
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Board-Kamera Setup</h1>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-rose-500 hover:text-rose-400 uppercase font-bold">
          ← Home
        </button>
      </header>

      <main className="max-w-md mx-auto pt-6 space-y-6">
        <div className="bg-[#120a0e] border border-rose-950/40 rounded-2xl p-6 space-y-5 shadow-xl">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white uppercase">Kameras Konfigurieren</h2>
            <p className="text-xs text-slate-400">
              Wähle, wie viele Kameras du für dein automatisches Dartboard verwenden möchtest.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((num) => (
              <button
                key={num}
                onClick={() => setCameras(num)}
                className={`py-3 rounded-xl border text-xs font-bold font-mono transition-all ${
                  cameras === num
                    ? "bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/30"
                    : "bg-slate-950 border-slate-800 text-slate-400"
                }`}
              >
                {num} {num === 1 ? "Kamera" : "Kameras"}
              </button>
            ))}
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 text-center">
            <p className="text-xs text-emerald-400 font-mono">
              Status: Bereit zur Erkennung ({cameras} Kamera/n aktiv)
            </p>
          </div>

          <button
            onClick={() => alert("Kamera-Kalibrierung gestartet...")}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3 rounded-xl uppercase tracking-wider text-xs transition-all shadow-lg shadow-emerald-500/20"
          >
            Kamera Kalibrieren
          </button>
        </div>
      </main>

      {/* FLOATING BOTTOM BAR */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/online")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🌐</span>
          <span>Online</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}
