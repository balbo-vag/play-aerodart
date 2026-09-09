"use client";

import React from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function NewGamePage() {
  const router = useRouter();

  // Wir leiten vorerst alle Modi auf eine stabile Spiel-Setup-Seite oder X01 um, 
  // damit keine 404-Fehler mehr auftreten.
  const gameModes = [
    { title: "X01 MATCH", badge: "Klassisch", desc: "Der Standard. Herunterzählen von Startpunkten bis auf Punkt Null mit Checkout.", route: "/dashboard/new-game/x01" },
    { title: "BOB'S 27", badge: "Training", desc: "Starte mit 27 Punkten. Treffe die geforderten Doppel um Punkte zu sammeln.", route: "/dashboard/new-game/x01" },
    { title: "CRICKET", badge: "Taktik", desc: "Besetze die Felder 15 bis 20 und das Bullseye vor deinem Gegner.", route: "/dashboard/new-game/x01" },
    { title: "AROUND THE CLOCK", badge: "Präzision", desc: "Treffe nacheinander alle Segmente von 1 bis 20 und schließe mit Bull ab.", route: "/dashboard/new-game/x01" },
    { title: "HALVE IT / SHANGHAI", badge: "Party", desc: "Sammle Punkte auf vorgegebene Ziele. Bei Fehlschuss halbiert sich dein Score.", route: "/dashboard/new-game/x01" },
    { title: "HIGH SCORE", badge: "Power", desc: "Wer erzielt in 7 Runden (21 Darts) die höchste Punktzahl?", route: "/dashboard/new-game/x01" },
    { title: "ELIMINATION", badge: "Party", desc: "Erreiche die genaue Punktzahl des Gegners, um ihn wieder auf 0 zu werfen.", route: "/dashboard/new-game/x01" },
    { title: "170 / CHECKOUT TRAINER", badge: "Pro Training", desc: "Trainiere spezifische High-Finish-Wege ab 170 unter Zeitdruck.", route: "/dashboard/new-game/x01" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      {/* HEADER */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard")}
          className="text-xs font-mono font-bold text-slate-400 hover:text-rose-400 transition-colors bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl"
        >
          ← ZURÜCK ZUM DASHBOARD
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-black uppercase text-white tracking-wider">Wähle deinen Spielmodus</h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">Klicke auf einen Modus, um ihn anschließend anzupassen.</p>
        </div>

        {/* Responsive Grid für Desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {gameModes.map((mode, idx) => (
            <div
              key={idx}
              onClick={() => router.push(mode.route)}
              className="bg-gradient-to-br from-[#130b0e] to-[#0d090c] border border-rose-950/60 hover:border-rose-500/50 rounded-2xl p-5 cursor-pointer transition-all hover:scale-[1.01] shadow-lg flex flex-col justify-between space-y-4 group"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg md:text-xl font-black text-white tracking-wide group-hover:text-rose-400 transition-colors">
                  {mode.title}
                </h3>
                <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
                  {mode.badge}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {mode.desc}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* ZENTRALE BOTTOM NAV */}
      <BottomNav />
    </div>
  );
}
