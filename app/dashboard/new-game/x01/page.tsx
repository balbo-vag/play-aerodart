"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01GamePage() {
  const router = useRouter();

  // Spiel-Konfiguration & State
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<string>("Double Out");
  const [players, setPlayers] = useState<string[]>(["Spieler 1", "Bot (Medium)"]);
  const [scores, setScores] = useState<{ [key: string]: number }>({ "Spieler 1": 501, "Bot (Medium)": 501 });
  
  // Historie für Averages & Darts-Zählung
  const [dartsThrown, setDartsThrown] = useState<{ [key: string]: number }>({ "Spieler 1": 0, "Bot (Medium)": 0 });
  const [totalPointsScored, setTotalPointsScored] = useState<{ [key: string]: number }>({ "Spieler 1": 0, "Bot (Medium)": 0 });

  const [currentTurnInput, setCurrentTurnInput] = useState<string>("");
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [winner, setWinner] = useState<string | null>(null);

  // Einfache Checkout-Tabelle für Restpunkte ≤ 170
  const getCheckoutPath = (score: number) => {
    if (score > 170 || score === 1) return null;
    const checkouts: { [key: number]: string } = {
      170: "T20 - T20 - Bull",
      167: "T20 - T19 - Bull",
      164: "T20 - T18 - Bull",
      161: "T20 - T17 - Bull",
      160: "T20 - T20 - D20",
      // Standard-Beispiele, bei kleineren Scores greifen einfache Doppel
    };
    if (checkouts[score]) return checkouts[score];
    if (score <= 40 && score % 2 === 0) return `D${score / 2}`;
    if (score <= 50 && score === 50) return `Bull`;
    if (score <= 50) return `1 - D${(score - 1) / 2}`;
    return `Restweg optimieren`;
  };

  const handleKeyPad = (val: string) => {
    if (winner) return;
    if (val === "DEL") {
      setCurrentTurnInput((prev) => prev.slice(0, -1));
    } else if (val === "ENTER") {
      submitScore();
    } else {
      if (currentTurnInput.length >= 3) return;
      setCurrentTurnInput((prev) => prev + val);
    }
  };

  const submitScore = () => {
    if (!currentTurnInput || winner || players.length === 0) return;
    const points = parseInt(currentTurnInput, 10);
    if (isNaN(points) || points > 180 || points < 0) {
      alert("Bitte gib einen Wert zwischen 0 und 180 ein.");
      setCurrentTurnInput("");
      return;
    }

    processPlayerTurn(points);
  };

  const processPlayerTurn = (points: number) => {
    const currentPlayer = players[activePlayerIndex];
    const currentScore = scores[currentPlayer];
    const newScore = currentScore - points;

    let isValidCheckout = true;
    if (newScore < 0 || newScore === 1) {
      isValidCheckout = false; // Überworfen
    }

    let updatedScores = { ...scores };
    let matchWon = false;

    if (newScore === 0 && isValidCheckout) {
      updatedScores[currentPlayer] = 0;
      setWinner(currentPlayer);
      matchWon = true;
    } else if (isValidCheckout) {
      updatedScores[currentPlayer] = newScore;
    }

    // Averages aktualisieren
    const newDarts = dartsThrown[currentPlayer] + 3;
    const newTotal = totalPointsScored[currentPlayer] + (isValidCheckout ? points : 0);
    
    setDartsThrown({ ...dartsThrown, [currentPlayer]: newDarts });
    setTotalPointsScored({ ...totalPointsScored, [currentPlayer]: newTotal });
    setScores(updatedScores);
    setCurrentTurnInput("");

    if (!matchWon) {
      const nextIndex = (activePlayerIndex + 1) % players.length;
      setActivePlayerIndex(nextIndex);

      // Falls der nächste Spieler ein Bot ist, automatisch nach 1 Sekunde werfen lassen
      if (players[nextIndex].includes("Bot")) {
        setTimeout(() => simulateBotTurn(nextIndex, updatedScores[players[nextIndex]]), 1000);
      }
    }
  };

  const simulateBotTurn = (botIndex: number, botScore: number) => {
    if (winner) return;
    // Einfache Bot-Logik (wirft im Schnitt 45-60 Punkte)
    const botPoints = Math.min(botScore, Math.floor(Math.random() * 40) + 26);
    
    const botName = players[botIndex];
    const newScore = botScore - botPoints;
    let matchWon = false;
    let updatedScores = { ...scores };

    if (newScore === 0) {
      updatedScores[botName] = 0;
      setWinner(botName);
      matchWon = true;
    } else if (newScore > 1) {
      updatedScores[botName] = newScore;
    }

    setScores(updatedScores);
    setDartsThrown(prev => ({ ...prev, [botName]: prev[botName] + 3 }));
    setTotalPointsScored(prev => ({ ...prev, [botName]: prev[botName] + botPoints }));

    if (!matchWon) {
      setActivePlayerIndex((prev) => (prev + 1) % players.length);
    }
  };

  // 3-Dart-Average berechnen
  const getAverage = (player: string) => {
    const darts = dartsThrown[player];
    if (darts === 0) return "0.00";
    return ((totalPointsScored[player] / darts) * 3).toFixed(2);
  };

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard/new-game")}
          className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl"
        >
          🎯 Neues Spiel
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        
        {/* INFO HEADER & CHECKOUT GUIDE */}
        <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                X01 ({startScore})
              </span>
              <span className="text-xs font-mono text-slate-400">Modus: {checkoutMode}</span>
            </div>
            <h2 className="text-lg font-black text-white mt-1 uppercase">Aktueller Checkout-Weg</h2>
          </div>
          {/* Checkout-Vorschlag für den aktiven Spieler */}
          <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-2xl text-center">
            <p className="text-[10px] font-mono uppercase text-slate-400">Empfehlung für {players[activePlayerIndex]}</p>
            <p className="text-sm font-black font-mono text-amber-400">
              {getCheckoutPath(scores[players[activePlayerIndex]]) || "Kein Checkout"}
            </p>
          </div>
        </div>

        {/* SCOREBOARD GRID (Spieler & Averages) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {players.map((player, idx) => {
            const isActive = activePlayerIndex === idx && !winner;
            return (
              <div
                key={player}
                className={`p-6 rounded-3xl border transition-all flex flex-col justify-between ${
                  isActive
                    ? "bg-rose-950/20 border-rose-500 shadow-lg shadow-rose-950/30 ring-1 ring-rose-500/50"
                    : "bg-[#120a0e] border-rose-950/80 opacity-80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-300 uppercase tracking-wide truncate max-w-[150px]">
                    {player} {isActive && " 👈"}
                  </span>
                  <span className="text-xs font-mono text-rose-400 font-bold">
                    Avg: {getAverage(player)}
                  </span>
                </div>

                <div className="my-6 text-center">
                  <span className="text-6xl font-black font-mono tracking-tighter text-white">
                    {scores[player] !== undefined ? scores[player] : startScore}
                  </span>
                </div>

                {winner === player && (
                  <div className="bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-center py-2 rounded-xl text-xs uppercase tracking-wider animate-bounce">
                    Gewinner! 👑
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* KEYPAD (Nur anzeigen wenn kein Bot am Zug ist und kein Gewinner feststeht) */}
        {!winner && !players[activePlayerIndex].includes("Bot") ? (
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-6 max-w-md mx-auto space-y-4 shadow-xl">
            <div className="text-center space-y-1">
              <p className="text-xs text-slate-400 uppercase font-mono">Eingabe für</p>
              <p className="text-lg font-black text-rose-400 uppercase">{players[activePlayerIndex]}</p>
              <div className="h-12 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center text-2xl font-black font-mono text-white tracking-widest mt-2">
                {currentTurnInput || "0"}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "DEL", "0", "ENTER"].map((btn) => (
                <button
                  key={btn}
                  onClick={() => handleKeyPad(btn)}
                  className={`py-3.5 rounded-xl font-black text-sm transition-all ${
                    btn === "ENTER"
                      ? "bg-rose-600 hover:bg-rose-500 text-white col-span-1 shadow-lg shadow-rose-950/50"
                      : btn === "DEL"
                      ? "bg-slate-900 border border-slate-800 text-rose-400 hover:bg-slate-800"
                      : "bg-slate-900 border border-slate-800 text-white hover:bg-slate-800"
                  }`}
                >
                  {btn}
                </button>
              ))}
            </div>
          </div>
        ) : players[activePlayerIndex].includes("Bot") && !winner ? (
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-8 text-center space-y-3 max-w-md mx-auto">
            <span className="text-3xl animate-spin inline-block">🤖</span>
            <h3 className="text-base font-bold text-white uppercase">Bot denkt nach...</h3>
            <p className="text-xs text-slate-400">{players[activePlayerIndex]} wirft seine Darts.</p>
          </div>
        ) : null}

        {/* GEWINNER SCREEN */}
        {winner && (
          <div className="bg-[#120a0e] border border-amber-500/50 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto">
            <span className="text-4xl">🏆</span>
            <h3 className="text-xl font-black text-white uppercase">Match beendet!</h3>
            <p className="text-xs text-slate-400">Gewinner ist <span className="text-amber-400 font-bold">{winner}</span>.</p>
            <button
              onClick={() => router.push("/dashboard/new-game")}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
            >
              Neues Spiel starten 🎯
            </button>
          </div>
        )}

      </main>

      <BottomNav />
    </div>
  );
}
