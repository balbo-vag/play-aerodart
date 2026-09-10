"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01MatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  const [matchData, setMatchData] = useState<any>(null);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [winner, setWinner] = useState<string | null>(null);

  // Wurf & Statistiken pro Spieler
  const [currentTurnDarts, setCurrentTurnDarts] = useState<number[]>([0, 0, 0]); // 3 Kacheln für Würfe
  const [currentDartIndex, setCurrentDartIndex] = useState<number>(0);
  const [dartsThrownLeg, setDartsThrownLeg] = useState<{ [key: string]: number }>({});
  const [totalDartsMatch, setTotalDartsMatch] = useState<{ [key: string]: number }>({});
  const [totalPointsMatch, setTotalPointsMatch] = useState<{ [key: string]: number }>({});
  
  // High Scores (60+, 100+, 140+, 180)
  const [statsHigh, setStatsHigh] = useState<{ [key: string]: { s60: number; s100: number; s140: number; s180: number } }>({});

  useEffect(() => {
    if (matchId) {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const match = history.find((m: any) => m.matchId === matchId);
      if (match) {
        setMatchData(match);
        setScores(match.scores || {});
        
        const initialDarts: any = {};
        const initialStats: any = {};
        match.players.forEach((p: string) => {
          initialDarts[p] = 0;
          initialStats[p] = { s60: 0, s100: 0, s140: 0, s180: 0 };
        });
        setDartsThrownLeg(initialDarts);
        setTotalDartsMatch(initialDarts);
        setTotalPointsMatch(initialDarts);
        setStatsHigh(initialStats);
      }
    }
  }, [matchId]);

  // Checkout-Wege Berechnung (Gelb in den Kacheln / Anzeige)
  const getCheckoutWay = (score: number) => {
    if (score > 170 || score === 1) return null;
    const checkouts: { [key: number]: string } = {
      170: "T20 • T20 • Bull",
      167: "T20 • T19 • Bull",
      164: "T20 • T18 • Bull",
      161: "T20 • T17 • Bull",
      160: "T20 • T20 • D20",
    };
    if (checkouts[score]) return checkouts[score];
    if (score <= 40 && score % 2 === 0) return `D${score / 2}`;
    if (score === 50) return `Bull`;
    if (score <= 50) return `1 • D${(score - 1) / 2}`;
    return `Finish mgl.`;
  };

  const handleKeyPad = (val: string | number) => {
    if (winner || !matchData) return;

    if (val === "DEL") {
      if (currentDartIndex > 0) {
        const newDarts = [...currentTurnDarts];
        newDarts[currentDartIndex - 1] = 0;
        setCurrentTurnDarts(newDarts);
        setCurrentDartIndex(currentDartIndex - 1);
      }
    } else if (val === "ENTER") {
      submitTurn();
    } else {
      if (currentDartIndex < 3) {
        const newDarts = [...currentTurnDarts];
        newDarts[currentDartIndex] = Number(val);
        setCurrentTurnDarts(newDarts);
        setCurrentDartIndex(currentDartIndex + 1);
        if (currentDartIndex + 1 === 3) {
          // Automatisch absenden bei 3 Darts
          setTimeout(() => submitTurn(newDarts), 200);
        }
      }
    }
  };

  const submitTurn = (forcedDarts?: number[]) => {
    const darts = forcedDarts || currentTurnDarts;
    const totalPoints = darts.reduce((a, b) => a + b, 0);

    if (totalPoints > 180) {
      alert("Ungültiger Wurf (max 180 Punkte).");
      setCurrentTurnDarts([0, 0, 0]);
      setCurrentDartIndex(0);
      return;
    }

    const currentPlayer = matchData.players[activePlayerIndex];
    const currentScore = scores[currentPlayer];
    const newScore = currentScore - totalPoints;

    let valid = true;
    if (newScore < 0 || newScore === 1) valid = false; // Überworfen

    let updatedScores = { ...scores };
    let matchWon = false;

    if (newScore === 0 && valid) {
      updatedScores[currentPlayer] = 0;
      setWinner(currentPlayer);
      matchWon = true;
    } else if (valid) {
      updatedScores[currentPlayer] = newScore;
    }

    // Statistiken aktualisieren
    const dCount = darts.filter(d => d > 0).length || 3;
    const newLegDarts = (dartsThrownLeg[currentPlayer] || 0) + dCount;
    const newMatchDarts = (totalDartsMatch[currentPlayer] || 0) + dCount;
    const newMatchPoints = (totalPointsMatch[currentPlayer] || 0) + (valid ? totalPoints : 0);

    setDartsThrownLeg({ ...dartsThrownLeg, [currentPlayer]: newLegDarts });
    setTotalDartsMatch({ ...totalDartsMatch, [currentPlayer]: newMatchDarts });
    setTotalPointsMatch({ ...totalPointsMatch, [currentPlayer]: newMatchPoints });
    setScores(updatedScores);

    // High Scores erfassen
    if (valid) {
      let h = { ...statsHigh[currentPlayer] };
      if (totalPoints >= 180) h.s180++;
      else if (totalPoints >= 140) h.s140++;
      else if (totalPoints >= 100) h.s100++;
      else if (totalPoints >= 60) h.s60++;
      setStatsHigh({ ...statsHigh, [currentPlayer]: h });
    }

    setCurrentTurnDarts([0, 0, 0]);
    setCurrentDartIndex(0);

    if (!matchWon) {
      const nextIdx = (activePlayerIndex + 1) % matchData.players.length; // Korrektur Modulo
      const nextIndex = (activePlayerIndex + 1) % matchData.players.length;
      setActivePlayerIndex(nextIndex);

      // Bot Simulation
      if (matchData.players[nextIndex].includes("Bot")) {
        setTimeout(() => simulateBot(nextIndex, updatedScores[matchData.players[nextIndex]]), 800);
      }
    }
  };

  const simulateBot = (botIndex: number, botScore: number) => {
    if (winner || !matchData) return;
    const avg = matchData.botDifficulty || 50;
    const points = Math.min(botScore, Math.max(10, Math.floor(avg * 0.8 + Math.random() * 25)));
    const botName = matchData.players[botIndex];
    const newScore = botScore - points;
    
    let updatedScores = { ...scores };
    let matchWon = false;

    if (newScore === 0) {
      updatedScores[botName] = 0;
      setWinner(botName);
      matchWon = true;
    } else if (newScore > 1) {
      updatedScores[botName] = newScore;
    }

    setScores(updatedScores);
    setTotalDartsMatch(prev => ({ ...prev, [botName]: prev[botName] + 3 }));
    setTotalPointsMatch(prev => ({ ...prev, [botName]: prev[botName] + points }));

    if (!matchWon) {
      setActivePlayerIndex((prev) => (prev + 1) % matchData.players.length);
    }
  };

  const getLegAvg = (player: string) => {
    const darts = dartsThrownLeg[player] || 0;
    if (darts === 0) return "0.0";
    const pts = totalPointsMatch[player] || 0; // Vereinfacht auf Leg/Match
    return ((pts / Math.max(darts, 1)) * 3).toFixed(1);
  };

  const getMatchAvg = (player: string) => {
    const darts = totalDartsMatch[player] || 0;
    if (darts === 0) return "0.0";
    const pts = totalPointsMatch[player] || 0;
    return ((pts / darts) * 3).toFixed(2);
  };

  if (!matchData) return <div className="min-h-screen bg-[#0f0b0e] text-white p-8">Lade Match...</div>;

  const currentPlayer = matchData.players[activePlayerIndex];
  const currentScore = scores[currentPlayer] || matchData.startScore;
  const checkoutText = getCheckoutWay(currentScore);

  return (
    <div className="min-h-screen bg-[#0f0b0e] text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-900/30 bg-[#0f0b0e]/90 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <div className="flex gap-2">
          <button onClick={() => router.push("/dashboard/matches")} className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl">
            📜 Matches
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        
        {/* TOP INFO & CHECKOUT */}
        <div className="bg-[#181116] border border-rose-950/80 rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                X01 ({matchData.startScore}) • {matchData.checkoutMode}
              </span>
              <span className="text-xs font-mono text-slate-400">Lobby: {matchId.substring(0, 6)}</span>
            </div>
            <h2 className="text-xl font-black text-white mt-1 uppercase">Aktiver Spieler: <span className="text-rose-400">{currentPlayer}</span></h2>
          </div>

          {/* Checkout Anzeige in Gelb wenn Finish-Bereich */}
          {checkoutText && (
            <div className="bg-amber-500/10 border border-amber-500/40 px-5 py-2.5 rounded-2xl text-center animate-pulse">
              <p className="text-[10px] font-mono uppercase text-amber-400 font-bold">Empfohlener Checkout-Weg</p>
              <p className="text-sm font-black font-mono text-amber-300 tracking-wider">
                {checkoutText}
              </p>
            </div>
          )}
        </div>

        {/* RESPONSIVES SCOREBOARD GRID FÜR BIS ZU 8 SPIELER */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${matchData.players.length > 2 ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} gap-4`}>
          {matchData.players.map((player: string, idx: number) => {
            const isActive = activePlayerIndex === idx && !winner;
            const stats = statsHigh[player] || { s60: 0, s100: 0, s140: 0, s180: 0 };
            return (
              <div
                key={player}
                className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                  isActive
                    ? "bg-rose-950/30 border-rose-500 shadow-lg shadow-rose-950/50 ring-2 ring-rose-500/50"
                    : "bg-[#181116] border-slate-800/80 opacity-85"
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-800/50 pb-2">
                  <span className="font-bold text-sm text-white uppercase tracking-wide truncate max-w-[120px]">
                    {player} {isActive && " 👈"}
                  </span>
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-slate-400 block">Leg AVG: <strong className="text-rose-400">{getLegAvg(player)}</strong></span>
                    <span className="text-[10px] font-mono text-slate-400">Match AVG: <strong className="text-slate-200">{getMatchAvg(player)}</strong></span>
                  </div>
                </div>

                <div className="my-4 text-center">
                  <span className="text-5xl font-black font-mono tracking-tighter text-white">
                    {scores[player] !== undefined ? scores[player] : matchData.startScore}
                  </span>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">
                    Darts im Leg: {dartsThrownLeg[player] || 0}
                  </div>
                </div>

                {/* High Scores Zähler & Stats */}
                <div className="grid grid-cols-4 gap-1 text-center bg-slate-900/60 p-2 rounded-xl border border-slate-800/50 text-[10px] font-mono">
                  <div><span className="text-slate-400 block">60+</span><strong className="text-white">{stats.s60}</strong></div>
                  <div><span className="text-slate-400 block">100+</span><strong className="text-white">{stats.s100}</strong></div>
                  <div><span className="text-slate-400 block">140+</span><strong className="text-white">{stats.s140}</strong></div>
                  <div><span className="text-rose-400 block">180</span><strong className="text-rose-400">{stats.s180}</strong></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* INPUT & 3 KACHELN FÜR WÜRFE */}
        {!winner && !currentPlayer.includes("Bot") ? (
          <div className="bg-[#181116] border border-rose-950/80 rounded-3xl p-6 max-w-lg mx-auto space-y-6 shadow-2xl">
            
            {/* 3 Kacheln für die einzelnen Darts */}
            <div className="space-y-2 text-center">
              <p className="text-xs text-slate-400 uppercase font-mono">Geworfene Darts (Aktueller Turn)</p>
              <div className="grid grid-cols-3 gap-3">
                {currentTurnDarts.map((dartVal, dIdx) => (
                  <div
                    key={dIdx}
                    className={`h-16 rounded-2xl border flex flex-col items-center justify-center font-mono font-black text-2xl transition-all ${
                      currentDartIndex === dIdx
                        ? "bg-rose-600/20 border-rose-500 text-rose-300 shadow-md ring-1 ring-rose-500"
                        : "bg-slate-900 border-slate-800 text-white"
                    }`}
                  >
                    <span className="text-[9px] uppercase text-slate-400 font-sans">Dart {dIdx + 1}</span>
                    {dartVal}
                  </div>
                ))}
              </div>
            </div>

            {/* Ziffernblock */}
            <div className="grid grid-cols-3 gap-2">
              {[20, 19, 18, 17, 16, 15, 10, 5, 50, 0, "DEL", "ENTER"].map((btn) => (
                <button
                  key={String(btn)}
                  onClick={() => handleKeyPad(btn)}
                  className={`py-3.5 rounded-xl font-black text-sm transition-all ${
                    btn === "ENTER"
                      ? "bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-950"
                      : btn === "DEL"
                      ? "bg-slate-900 border border-slate-800 text-rose-400 hover:bg-slate-800"
                      : "bg-slate-900 border border-slate-800 text-white hover:bg-slate-800"
                  }`}
                >
                  {btn}
                </button>
              ))}
            </div>

            {/* Schnellauswahl gängiger Punktzahlen */}
            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800">
              {[26, 41, 45, 60, 81, 100, 140, 180].map((val) => (
                <button
                  key={val}
                  onClick={() => {
                    setCurrentTurnDarts([val, 0, 0]);
                    setCurrentDartIndex(1);
                  }}
                  className="py-2 bg-slate-900/80 border border-slate-800 hover:border-rose-500/50 rounded-xl text-xs font-mono font-bold text-slate-300"
                >
                  {val}
                </button>
              ))}
            </div>

          </div>
        ) : currentPlayer.includes("Bot") && !winner ? (
          <div className="bg-[#181116] border border-rose-950/80 rounded-3xl p-8 text-center space-y-3 max-w-md mx-auto">
            <span className="text-3xl animate-spin inline-block">🤖</span>
            <h3 className="text-base font-bold text-white uppercase">Bot am Zug...</h3>
            <p className="text-xs text-slate-400">{currentPlayer} wirft seine Darts.</p>
          </div>
        ) : null}

        {/* WINNER SCREEN */}
        {winner && (
          <div className="bg-[#181116] border border-amber-500/50 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto shadow-2xl animate-fadeIn">
            <span className="text-5xl">🏆</span>
            <h3 className="text-2xl font-black text-white uppercase">Match beendet!</h3>
            <p className="text-xs text-slate-400">Der Gewinner ist <span className="text-amber-400 font-bold text-sm">{winner}</span>.</p>
            <button
              onClick={() => router.push("/dashboard/new-game")}
              className="w-full py-4 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all"
            >
              Neues Match starten 🎯
            </button>
          </div>
        )}

      </main>

      <BottomNav />
    </div>
  );
}
