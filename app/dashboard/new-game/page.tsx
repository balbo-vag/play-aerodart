"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

interface GameMode {
  id: string;
  name: string;
  badge: string;
  description: string;
}

const GAME_MODES: GameMode[] = [
  { id: "X01", name: "X01 Match", badge: "Klassisch", description: "Der Standard. Herunterzählen von Startpunkten bis auf Punkt Null mit Checkout." },
  { id: "BOBS_27", name: "Bob's 27", badge: "Training", description: "Starte mit 27 Punkten. Treffe die geforderten Doppel um Punkte zu sammeln." },
  { id: "CRICKET", name: "Cricket", badge: "Taktik", description: "Besetze die Felder 15 bis 20 und das Bullseye vor deinem Gegner." },
  { id: "AROUND_THE_CLOCK", name: "Around the Clock", badge: "Präzision", description: "Treffe nacheinander alle Segmente von 1 bis 20 und schließe mit Bull ab." },
  { id: "HALVE_IT", name: "Halve It / Shanghai", badge: "Party", description: "Sammle Punkte auf vorgegebene Ziele. Bei Fehlschuss halbiert sich dein Score." },
  { id: "HIGH_SCORE", name: "High Score", badge: "Power", description: "Wer erzielt in 7 Runden (21 Darts) die höchste Punktzahl?" },
  { id: "ELIMINATION", name: "Elimination", badge: "Party", description: "Erreiche die genaue Punktzahl des Gegners, um ihn wieder auf 0 zu werfen." },
  { id: "CHECKOUT_TRAINER", name: "170 / Checkout Trainer", badge: "Pro Training", description: "Trainiere spezifische High-Finish-Wege ab 170 unter Zeitdruck." },
];

export default function NewGamePage() {
  const router = useRouter();
  
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);

  // Match Config Options
  const [x01Score, setX01Score] = useState<number>(501);
  const [inRule, setInRule] = useState<"straight" | "double" | "master">("straight");
  const [outRule, setOutRule] = useState<"straight" | "double" | "master">("double");
  const [legsToWin, setLegsToWin] = useState<number>(3);
  const [setsToWin, setSetsToWin] = useState<number>(1);
  const [opponentType, setOpponentType] = useState<"local" | "bot" | "friend">("bot");
  const [botLevel, setBotLevel] = useState<"easy" | "medium" | "hard" | "pro">("medium");

  const selectModeHandler = (mode: GameMode) => {
    setSelectedMode(mode);
    setStep(2);
  };

  const startMatch = () => {
    const config = {
      mode: selectedMode?.id,
      x01Score,
      inRule,
      outRule,
      legsToWin,
      setsToWin,
      opponentType,
      botLevel,
    };

    localStorage.setItem("aerodart_active_match", JSON.stringify(config));
    router.push("/dashboard/game");
  };

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans flex flex-col pb-28">
      {/* Header */}
      <header className="border-b border-rose-950/40 bg-[#0a0708]/85 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
            <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
          </div>

          <button
            onClick={() => (step === 2 ? setStep(1) : router.push("/dashboard"))}
            className="text-xs text-rose-500 hover:text-rose-400 transition-colors uppercase tracking-wider font-extrabold"
          >
            ← {step === 2 ? "Anderen Modus wählen" : "Zurück zum Dashboard"}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-8">
        
        {/* SCHRITT 1: SPIELMODUS AUSWÄHLEN */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-black text-white uppercase tracking-wider">Wähle deinen Spielmodus</h1>
              <p className="text-xs text-slate-400 mt-1">Klicke auf einen Modus, um ihn anschließend anzupassen.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {GAME_MODES.map((mode) => (
                <div
                  key={mode.id}
                  onClick={() => selectModeHandler(mode)}
                  className="bg-[#120a0e] border border-rose-900/30 hover:border-rose-500/80 rounded-2xl p-6 cursor-pointer transition-all hover:scale-[1.01] shadow-xl group"
                >
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-extrabold text-white group-hover:text-rose-400 transition-colors uppercase tracking-wider">{mode.name}</h3>
                    <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
                      {mode.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-3 leading-relaxed">{mode.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SCHRITT 2: REGELN & EINSTELLUNGEN */}
        {step === 2 && selectedMode && (
          <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl p-6 md:p-8 shadow-2xl space-y-8 max-w-2xl mx-auto">
            <div className="border-b border-slate-800/80 pb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">Modus Konfigurieren</span>
              <h1 className="text-3xl font-black text-white uppercase tracking-wider mt-1">{selectedMode.name}</h1>
            </div>

            {/* X01 spezifische Einstellungen */}
            {selectedMode.id === "X01" && (
              <div className="space-y-6">
                {/* Startpunkte Dropdown */}
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Startpunkte</label>
                  <select
                    value={x01Score}
                    onChange={(e) => setX01Score(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono text-emerald-400 font-bold focus:outline-none focus:border-rose-500"
                  >
                    {[170, 201, 301, 350, 501, 701, 1001].map((pts) => (
                      <option key={pts} value={pts}>{pts} Punkte</option>
                    ))}
                  </select>
                </div>

                {/* In / Out Regeln */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">In Rule</label>
                    <select
                      value={inRule}
                      onChange={(e) => setInRule(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-rose-500"
                    >
                      <option value="straight">Straight In</option>
                      <option value="double">Double In</option>
                      <option value="master">Master In</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Out Rule</label>
                    <select
                      value={outRule}
                      onChange={(e) => setOutRule(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-rose-500"
                    >
                      <option value="double">Double Out</option>
                      <option value="straight">Straight Out</option>
                      <option value="master">Master Out</option>
                    </select>
                  </div>
                </div>

                {/* First to Legs & Sets */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">First to Legs</label>
                    <select
                      value={legsToWin}
                      onChange={(e) => setLegsToWin(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
                    >
                      {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                        <option key={num} value={num}>{num} {num === 1 ? "Leg" : "Legs"}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">First to Sets</label>
                    <select
                      value={setsToWin}
                      onChange={(e) => setSetsToWin(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
                    >
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((num) => (
                        <option key={num} value={num}>{num} {num === 1 ? "Set" : "Sets"}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Gegner Auswahl */}
            <div className="space-y-4 pt-4 border-t border-slate-800/80">
              <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Gegner Auswählen</label>
              
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "bot", label: "🤖 Bot / KI" },
                  { id: "local", label: "🎯 Pass & Play" },
                  { id: "friend", label: "👥 Online Freund" },
                ].map((op) => (
                  <button
                    key={op.id}
                    onClick={() => setOpponentType(op.id as any)}
                    className={`py-3 px-2 rounded-xl border text-xs font-bold transition-all ${
                      opponentType === op.id
                        ? "bg-rose-600/20 border-rose-500 text-rose-400"
                        : "bg-slate-950 border-slate-800 text-slate-400"
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>

              {/* Bot-Stärke Dropdown */}
              {opponentType === "bot" && (
                <div className="space-y-2 pt-2">
                  <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Bot Stärke</label>
                  <select
                    value={botLevel}
                    onChange={(e) => setBotLevel(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-rose-500"
                  >
                    <option value="easy">Anfänger (~35 Average)</option>
                    <option value="medium">Fortgeschritten (~55 Average)</option>
                    <option value="hard">Profi (~75 Average)</option>
                    <option value="pro">Meister (~95 Average)</option>
                  </select>
                </div>
              )}
            </div>

            {/* Match Start Button */}
            <button
              onClick={startMatch}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-4 rounded-xl transition-all text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98"
            >
              🚀 Spiel Jetzt Starten
            </button>
          </div>
        )}

      </main>
    </div>
  );
}
