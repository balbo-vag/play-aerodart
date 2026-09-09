"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01GamePage() {
  const router = useRouter();
  
  // Spiel-Setup State
  const [step, setStep] = useState<"setup" | "playing">("setup");
  const [startScore, setStartScore] = useState<number>(501);
  const [opponentType, setOpponentType] = useState<"bot" | "local">("bot");
  const [botDifficulty, setBotDifficulty] = useState<number>(50); // z.B. 50er Schnitt

  // Live-Spiel State (vereinfacht für den Einstieg)
  const [playerScore, setPlayerScore] = useState<number>(501);
  const [botScore, setBotScore] = useState<number>(501);
  const [turn, setTurn] = useState<"player" | "bot">("player");
  const [inputDart, setInputDart] = useState<string>("");
  const [matchHistory, setMatchHistory] = useState<string[]>([]);

  const startGame = () => {
    setPlayerScore(startScore);
    setBotScore(startScore);
    setStep("playing");
  };

  const handleThrow = (scoreValue: number) => {
    if (turn !== "player") return;

    const newScore = playerScore - scoreValue;
    if (newScore < 0) {
      setMatchHistory((prev) => [`❌ Überworfen (${scoreValue})`, ...prev]);
    } else {
      setPlayerScore(newScore);
      setMatchHistory((prev) => [`🎯 Du warfst: ${scoreValue} (Rest: ${newScore})`, ...prev]);

      if (newScore === 0) {
        alert("🎉 Glückwunsch! Du hast das Spiel gewonnen!");
        router.push("/dashboard");
        return;
      }
    }

    // Bot ist dran
    setTurn("bot");
    setTimeout(() => {
      // Einfache Bot-Logik basierend auf der Schwierigkeit
      const botThrow = Math.min(botScore, Math.floor(Math.random() * botDifficulty) + 10);
      const nextBotScore = botScore - botThrow;
      setBotScore(nextBotScore);
      setMatchHistory((prev) => [`🤖 Bot warf: ${botThrow} (Rest: ${nextBotScore})`, ...prev]);

      if (nextBotScore === 0) {
        alert("🤖 Der Bot hat das Spiel gewonnen!");
        router.push("/dashboard");
        return;
      }
      setTurn("player");
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      {/* HEADER */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard/new-game")}
          className="text-xs font-mono font-bold text-slate-400 hover:text-rose-400 transition-colors bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl"
        >
          ← MODUS WECHSELN
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-6">
        {step === "setup" ? (
          /* --- SETUP ANSICHT --- */
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-wider">X01 Match konfigurieren</h1>
              <p className="text-xs text-slate-400 mt-1">Wähle deine Spielregeln und ob du gegen einen Bot antreten möchtest.</p>
            </div>

            {/* Start Score */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Startpunkte</label>
              <div className="grid grid-cols-2 gap-3">
                {[301, 501].map((score) => (
                  <button
                    key={score}
                    onClick={() => setStartScore(score)}
                    className={`py-3 rounded-xl font-mono font-bold text-sm border transition-all ${
                      startScore === score
                        ? "bg-rose-600 border-rose-500 text-white shadow-lg"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>

            {/* Gegner Auswahl */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Gegner</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setOpponentType("bot")}
                  className={`py-3 rounded-xl font-bold text-xs border transition-all ${
                    opponentType === "bot"
                      ? "bg-rose-600 border-rose-500 text-white shadow-lg"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  🤖 Gegen Bot spielen
                </button>
                <button
                  onClick={() => setOpponentType("local")}
                  className={`py-3 rounded-xl font-bold text-xs border transition-all ${
                    opponentType === "local"
                      ? "bg-rose-600 border-rose-500 text-white shadow-lg"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  👥 Lokales Match (2 Spieler)
                </button>
              </div>
            </div>

            {/* Bot Schwierigkeit */}
            {opponentType === "bot" && (
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">
                  Bot Stärke (Ø pro Aufnahme): <span className="text-rose-400 font-mono">{botDifficulty}</span>
                </label>
                <input
                  type="range"
                  min="20"
                  max="120"
                  step="5"
                  value={botDifficulty}
                  onChange={(e) => setBotDifficulty(Number(e.target.value))}
                  className="w-full accent-rose-500 cursor-pointer"
                />
              </div>
            )}

            <button
              onClick={startGame}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-rose-600 to-emerald-600 text-white font-black uppercase tracking-wider text-sm shadow-2xl hover:opacity-95 transition-all"
            >
              Spiel starten 🎯
            </button>
          </div>
        ) : (
          /* --- LIVE SPIEL ANSICHT --- */
          <div className="space-y-6">
            {/* Scoreboard */}
            <div className="grid grid-cols-2 gap-4">
              <div className={`p-5 rounded-2xl border text-center transition-all ${turn === "player" ? "bg-rose-950/30 border-rose-500/80 shadow-lg" : "bg-[#120a0e] border-rose-950/60 opacity-70"}`}>
                <p className="text-xs font-bold uppercase text-slate-400">Du</p>
                <p className="text-4xl md:text-5xl font-mono font-black text-white mt-2">{playerScore}</p>
              </div>
              <div className={`p-5 rounded-2xl border text-center transition-all ${turn === "bot" ? "bg-emerald-950/30 border-emerald-500/80 shadow-lg" : "bg-[#120a0e] border-rose-950/60 opacity-70"}`}>
                <p className="text-xs font-bold uppercase text-slate-400">{opponentType === "bot" ? `Bot (Ø ${botDifficulty})` : "Spieler 2"}</p>
                <p className="text-4xl md:text-5xl font-mono font-black text-white mt-2">{botScore}</p>
              </div>
            </div>

            {/* Eingabe-Tasten (Schnell-Eingabe für Würfe) */}
            {turn === "player" ? (
              <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-6 space-y-4 shadow-xl text-center">
                <p className="text-xs font-mono text-emerald-400 font-bold animate-pulse">Du bist am Zug – Wähle deine geworfene Punktzahl:</p>
                
                <div className="grid grid-cols-4 gap-2">
                  {[26, 41, 45, 60, 81, 100, 140, 180].map((val) => (
                    <button
                      key={val}
                      onClick={() => handleThrow(val)}
                      className="py-3 bg-slate-900 hover:bg-rose-600 border border-slate-800 hover:border-rose-500 rounded-xl font-mono font-bold text-white transition-all shadow"
                    >
                      {val}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <input
                    type="number"
                    placeholder="Eigener Wert (0-180)"
                    value={inputDart}
                    onChange={(e) => setInputDart(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-rose-500"
                  />
                  <button
                    onClick={() => {
                      const val = parseInt(inputDart);
                      if (!isNaN(val) && val >= 0 && val <= 180) {
                        handleThrow(val);
                        setInputDart("");
                      }
                    }}
                    className="px-6 py-3 bg-rose-600 hover:bg-rose-500 rounded-xl font-bold text-white text-xs transition-all shadow"
                  >
                    Eintragen
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#120a0e] border border-emerald-950/80 rounded-2xl p-6 text-center shadow-xl">
                <p className="text-xs font-mono text-emerald-400 font-bold animate-pulse">🤖 Gegner wirft...</p>
              </div>
            )}

            {/* Verlauf */}
            <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-5 space-y-2 shadow-xl">
              <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Wurf-Historie</h3>
              <div className="max-h-40 overflow-y-auto space-y-1.5 font-mono text-xs pr-1">
                {matchHistory.map((log, idx) => (
                  <div key={idx} className="bg-slate-900/60 border border-slate-800/60 px-3 py-2 rounded-lg text-slate-300">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
