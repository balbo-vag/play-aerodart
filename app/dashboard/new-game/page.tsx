"use client";

import React from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";

export default function NewGamePage() {
  const router = useRouter();

  const gameModes = [
    { id: "x01", title: "X01 MATCH", tag: "Klassisch", desc: "Der Standard. Herunterzählen von Startpunkten bis auf Punkt Null mit Checkout.", active: true, path: "/dashboard/new-game/x01" },
    { id: "bob", title: "BOB'S 27", tag: "Training", desc: "Starte mit 27 Punkten. Treffe die geforderten Doppel um Punkte zu sammeln.", active: false },
    { id: "cricket", title: "CRICKET", tag: "Taktik", desc: "Besetze die Felder 15 bis 20 und das Bullseye vor deinem Gegner.", active: false },
    { id: "atc", title: "AROUND THE CLOCK", tag: "Präzision", desc: "Treffe nacheinander alle Segmente von 1 bis 20 und schließe mit Bull ab.", active: false },
    { id: "halve", title: "HALVE IT / SHANGHAI", tag: "Party", desc: "Sammle Punkte auf vorgegebene Ziele. Bei Fehlschuss halbiert sich dein Score.", active: false },
    { id: "high", title: "HIGH SCORE", tag: "Power", desc: "Wer erzielt in 7 Runden (21 Darts) die höchste Punktzahl?", active: false },
    { id: "elim", title: "ELIMINATION", tag: "Party", desc: "Erreiche die genaue Punktzahl des Gegners, um ihn wieder auf 0 zu werfen.", active: false },
    { id: "170", title: "170 / CHECKOUT TRAINER", tag: "Pro Training", desc: "Trainiere spezifische High-Finish-Wege ab 170 unter Zeitdruck.", active: false },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />
      
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          ← Home
        </button>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white tracking-wide">Wähle deinen Spielmodus</h1>
          <p className="text-xs text-slate-400 mt-1">Klicke auf einen Modus, um ihn im nächsten Schritt anzupassen.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {gameModes.map((mode) => (
            <div
              key={mode.id}
              onClick={() => mode.active && mode.path && router.push(mode.path)}
              className={`bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 transition-all shadow-xl flex flex-col justify-between ${
                mode.active
                  ? "hover:border-cyan-400/60 cursor-pointer group hover:bg-white/[0.05]"
                  : "opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black text-white group-hover:text-cyan-300 transition-colors">
                    {mode.title}
                  </h3>
                  <span className="text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-3 py-1 rounded-full uppercase">
                    {mode.tag}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{mode.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-500">{mode.active ? "Verfügbar" : "Demnächst"}</span>
                <span className={mode.active ? "text-cyan-400 font-bold group-hover:translate-x-1 transition-transform" : "text-slate-600"}>
                  {mode.active ? "Konfigurieren →" : "Gesperrt"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
