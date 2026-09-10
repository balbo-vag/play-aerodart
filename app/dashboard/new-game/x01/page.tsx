"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

interface Player {
  id: string;
  name: string;
  isBot: boolean;
  botLevel?: number;
  score: number;
  legsWon: number;
  setsWon: number;
}

export default function X01GamePage() {
  const router = useRouter();

  // --- SETUP STATE ---
  const [startScoreOption, setStartScoreOption] = useState<string>("501");
  const [customScoreInput, setCustomScoreInput] = useState<string>("501");
  const [outMode, setOutMode] = useState<"double" | "single" | "master">("double");
  
  // Modus: First to / Best of & Legs / Sets
  const [matchModeType, setMatchModeType] = useState<"legs" | "sets">("legs");
  const [matchSubType, setMatchSubType] = useState<"firstTo" | "bestOf">("firstTo");
  const [targetValue, setTargetValue] = useState<number>(3); // Standardwert

  const [players, setPlayers] = useState<Player[]>([
    { id: "1", name: "Du", isBot: false, score: 501, legsWon: 0, setsWon: 0 },
    { id: "2", name: "Bot Pro", isBot: true, botLevel: 60, score: 501, legsWon: 0, setsWon: 0 },
  ]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newBotLevel, setNewBotLevel] = useState<number>(50);

  // --- LIVE SPIEL STATE ---
  const [step, setStep] = useState<"setup" | "playing" | "summary">("setup");
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  
  const [currentRoundDarts, setCurrentRoundDarts] = useState<number[]>([]);
  const [botLiveThrowText, setBotLiveThrowText] = useState<string>("");
  const [matchHistory, setMatchHistory] = useState<string[]>([]);
  
  // Animationen & Statistiken
  const [show180Animation, setShow180Animation] = useState<boolean>(false);
  const [animatingPlayerName, setAnimatingPlayerName] = useState<string>("");
  const [matchStats, setMatchStats] = useState<{
    winnerName: string;
    totalRounds: number;
    durationMinutes: number;
    startTime: number;
  } | null>(null);

  const startTimeRef = useRef<number>(0);

  // Lokalen Spieler hinzufügen
  const addLocalPlayer = () => {
    if (!newPlayerName.trim()) return;
    const finalScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
    setPlayers([...players, { id: Date.now().toString(), name: newPlayerName.trim(), isBot: false, score: finalScore, legsWon: 0, setsWon: 0 }]);
    setNewPlayerName("");
  };

  const addBotPlayer = () => {
    const finalScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
    setPlayers([...players, { id: Date.now().toString(), name: `Bot (${newBotLevel} Avg)`, isBot: true, botLevel: newBotLevel, score: finalScore, legsWon: 0, setsWon: 0 }]);
  };

  const removePlayer = (id: string) => {
    if (players.length <= 1) {
      alert("Es muss mindestens 1 Spieler vorhanden sein!");
      return;
    }
    setPlayers(players.filter(p => p.id !== id));
  };

  const startGame = () => {
    const finalScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
    if (isNaN(finalScore) || finalScore <= 0) {
      alert("Bitte gib einen gültigen Startscore ein.");
      return;
    }

    const initializedPlayers = players.map(p => ({ ...p, score: finalScore, legsWon: 0, setsWon: 0 }));
    setPlayers(initializedPlayers);
    setActivePlayerIndex(0);
    setCurrentRoundDarts([]);
    startTimeRef.current = Date.now();
    setStep("playing");
    setMatchHistory([`🎯 X01 Match gestartet (${matchSubType === "firstTo" ? "First to" : "Best of"} ${targetValue} ${matchModeType}, ${outMode.toUpperCase()} OUT)`]);
  };

  // Auslösen der 180er Animation
  const trigger180Effect = (playerName: string) => {
    setAnimatingPlayerName(playerName);
    setShow180Animation(true);
    setTimeout(() => {
      setShow180Animation(false);
    }, 3500);
  };

  const isValidCheckout = (remainingAfterThrow: number, dartValue: number, isDoubleSegment: boolean, isBullseye: boolean): boolean => {
    if (remainingAfterThrow !== 0) return false;
    if (outMode === "single") return true;
    if (outMode === "double") return isDoubleSegment || (isBullseye && dartValue === 50);
    if (outMode === "master") return isDoubleSegment || isBullseye || dartValue > 20;
    return false;
  };

  const handleLocalDartThrow = (points: number, isDouble: boolean = false, isBull: boolean = false) => {
    if (step !== "playing") return;
    const currentPlayer = players[activePlayerIndex];

    if (points < 0 || points > 60) {
      alert("Ungültiger Dart-Wert.");
      return;
    }

    const newRound = [...currentRoundDarts, points];
    setCurrentRoundDarts(newRound);

    const currentScore = currentPlayer.score;
    const tempScore = currentScore - points;

    if (tempScore < 0 || tempScore === 1 || (tempScore === 0 && !isValidCheckout(tempScore, points, isDouble, isBull))) {
      setMatchHistory(prev => [`❌ ${currentPlayer.name} hat sich überworfen! (Rest bleibt ${currentScore})`, ...prev]);
      finishPlayerTurn(currentScore, newRound);
      return;
    }

    if (tempScore === 0) {
      checkLegWin(currentPlayer, tempScore, newRound);
      return;
    }

    if (newRound.length === 3) {
      const roundSum = newRound.reduce((a, b) => a + b, 0);
      if (roundSum === 180) {
        trigger180Effect(currentPlayer.name);
      }
      finishPlayerTurn(tempScore, newRound);
    } else {
      currentPlayer.score = tempScore;
      setPlayers([...players]);
    }
  };

  const handleLocalTotalThrow = (totalScore: number) => {
    if (totalScore < 0 || totalScore > 180) return;
    const currentPlayer = players[activePlayerIndex];
    const currentScore = currentPlayer.score;
    const tempScore = currentScore - totalScore;

    if (totalScore === 180) {
      trigger180Effect(currentPlayer.name);
    }

    if (tempScore < 0 || tempScore === 1) {
      setMatchHistory(prev => [`❌ ${currentPlayer.name} hat sich überworfen (${totalScore})!`, ...prev]);
      finishPlayerTurn(currentScore, [totalScore]);
      return;
    }

    if (tempScore === 0) {
      checkLegWin(currentPlayer, tempScore, [totalScore]);
      return;
    }

    finishPlayerTurn(tempScore, [totalScore]);
  };

  // --- KORREKTE GEWINN-LOGIK FÜR LEGS & SETS ---
  const checkLegWin = (winningPlayer: Player, newScore: number, dartsThrown: number[]) => {
    winningPlayer.score = newScore;
    const totalRoundScore = dartsThrown.reduce((a, b) => a + b, 0);
    
    if (totalRoundScore === 180) {
      trigger180Effect(winningPlayer.name);
    }

    setMatchHistory(prev => [
      `🎯 ${winningPlayer.name} wirft ${totalRoundScore} Pkt. und checkt aus! Rest: 0`,
      `🏁 ${winningPlayer.name} gewinnt das Leg!`,
      ...prev
    ]);

    winningPlayer.legsWon += 1;

    let matchWon = false;

    if (matchModeType === "legs") {
      // LEGS MODUS
      if (matchSubType === "firstTo") {
        // Z.B. First to 4 -> Gewonnen bei exakt 4 Legs
        if (winningPlayer.legsWon >= targetValue) {
          matchWon = true;
        }
      } else {
        // Best of X Legs (z.B. Best of 4: man braucht 3 Legs, Best of 5: man braucht 3 Legs)
        const requiredLegs = Math.floor(targetValue / 2) + 1;
        if (winningPlayer.legsWon >= requiredLegs) {
          matchWon = true;
        }
      }
    } else {
      // SETS MODUS (Standard: Ein Set wird gewonnen, wenn ein Spieler 3 Legs geholt hat)
      // Ein Set ist z.B. Best of 5 Legs (man braucht 3 Legs für 1 Set)
      const legsNeededForSet = 3; 

      if (winningPlayer.legsWon >= legsNeededForSet) {
        winningPlayer.setsWon += 1;
        winningPlayer.legsWon = 0;
        // Alle Spieler-Legs für das neue Set zurücksetzen
        players.forEach(p => p.legsWon = 0);

        setMatchHistory(prev => [`📦 ${winningPlayer.name} gewinnt das Set! (Stand: ${winningPlayer.setsWon} Sets)`, ...prev]);

        if (matchSubType === "firstTo") {
          // First to X Sets (z.B. First to 2 Sets)
          if (winningPlayer.setsWon >= targetValue) {
            matchWon = true;
          }
        } else {
          // Best of X Sets (z.B. Best of 3 Sets -> man braucht 2 Sets)
          const requiredSets = Math.floor(targetValue / 2) + 1;
          if (winningPlayer.setsWon >= requiredSets) {
            matchWon = true;
          }
        }
      }
    }

    if (matchWon) {
      finalizeMatch(winningPlayer.name);
    } else {
      // Nächstes Leg vorbereiten (Scores resetten)
      const baseScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
      players.forEach(p => p.score = baseScore);
      setPlayers([...players]);
      setCurrentRoundDarts([]);
      setActivePlayerIndex((activePlayerIndex + 1) % players.length);
    }
  };

  const finishPlayerTurn = (restScore: number, dartsThrown: number[]) => {
    const currentPlayer = players[activePlayerIndex];
    currentPlayer.score = restScore;
    const totalRoundScore = dartsThrown.reduce((a, b) => a + b, 0);

    setMatchHistory(prev => [
      `🎯 ${currentPlayer.name} beendet Aufnahme mit ${totalRoundScore} Pkt. Rest: ${restScore}`,
      ...prev
    ]);
    setPlayers([...players]);
    moveToNextPlayer();
  };

  const moveToNextPlayer = () => {
    setCurrentRoundDarts([]);
    let nextIndex = (activePlayerIndex + 1) % players.length;
    setActivePlayerIndex(nextIndex);

    const nextPlayer = players[nextIndex];
    if (nextPlayer.isBot && step === "playing") {
      executeBotLiveTurn(nextPlayer, nextIndex);
    }
  };

  const executeBotLiveTurn = (bot: Player, botIndex: number) => {
    if (step !== "playing") return;

    let avg = bot.botLevel || 50;
    let singleDartAvg = avg / 3;
    let currentBotScore = bot.score;
    let botRoundDarts: number[] = [];
    let dartStep = 0;

    const throwNextBotDart = () => {
      if (step !== "playing") return;
      if (dartStep >= 3 || currentBotScore === 0) {
        setBotLiveThrowText("");
        let updatedPlayers = [...players];
        updatedPlayers[botIndex].score = currentBotScore;
        setPlayers(updatedPlayers);

        const totalThrown = botRoundDarts.reduce((a, b) => a + b, 0);
        
        if (totalThrown === 180) {
          trigger180Effect(bot.name);
        }

        setMatchHistory(prev => [`🤖 ${bot.name} wirft insgesamt ${totalThrown} Pkt. Rest: ${currentBotScore}`, ...prev]);

        if (currentBotScore === 0) {
          checkLegWin(bot, currentBotScore, botRoundDarts);
          return;
        }

        let nextIndex = (botIndex + 1) % players.length;
        setActivePlayerIndex(nextIndex);
        if (players[nextIndex].isBot && step === "playing") {
          setTimeout(() => executeBotLiveTurn(players[nextIndex], nextIndex), 1000);
        }
        return;
      }

      let randomVal = Math.round(singleDartAvg + (Math.random() * 16 - 8));
      if (randomVal < 0) randomVal = 0;
      if (randomVal > 60) randomVal = 60;

      let tempScore = currentBotScore - randomVal;
      if (tempScore < 0 || tempScore === 1) {
        setBotLiveThrowText(`❌ ${bot.name} wirft ${randomVal} (Überworfen!)`);
        setMatchHistory(prev => [`❌ ${bot.name} hat sich überworfen mit Dart ${randomVal}`, ...prev]);
        setTimeout(() => {
          setBotLiveThrowText("");
          let nextIndex = (botIndex + 1) % players.length;
          setActivePlayerIndex(nextIndex);
          if (players[nextIndex].isBot && step === "playing") {
            setTimeout(() => executeBotLiveTurn(players[nextIndex], nextIndex), 1000);
          }
        }, 1200);
        return;
      }

      currentBotScore = tempScore;
      botRoundDarts.push(randomVal);
      setBotLiveThrowText(`🎯 ${bot.name} wirft Dart ${dartStep + 1}: ${randomVal} (Rest: ${currentBotScore})`);

      players[botIndex].score = currentBotScore;
      setPlayers([...players]);

      dartStep++;
      setTimeout(throwNextBotDart, 900);
    };

    setTimeout(throwNextBotDart, 600);
  };

  const finalizeMatch = (winnerName: string) => {
    const durationMin = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 60000));
    
    setMatchStats({
      winnerName,
      totalRounds: matchHistory.length,
      durationMinutes: durationMin,
      startTime: startTimeRef.current,
    });

    setStep("summary");

    try {
      const existingStatsRaw = localStorage.getItem("aerodart_user_stats");
      let stats = existingStatsRaw ? JSON.parse(existingStatsRaw) : { totalMatches: 0, totalWins: 0, history: [] };
      
      stats.totalMatches += 1;
      if (winnerName === players.find(p => !p.isBot)?.name || winnerName === "Du") {
        stats.totalWins += 1;
      }
      
      stats.history.unshift({
        mode: `X01 (${startScoreOption}) - ${matchSubType === "firstTo" ? "First to" : "Best of"} ${targetValue} ${matchModeType}`,
        winner: winnerName,
        date: new Date().toLocaleDateString(),
        duration: `${durationMin} Min`,
      });

      localStorage.setItem("aerodart_user_stats", JSON.stringify(stats));
    } catch (err) {
      console.error("Fehler beim Speichern der Statistik:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28 relative overflow-hidden">
      
      {show180Animation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="text-center space-y-4 p-8 border-4 border-rose-500 rounded-3xl bg-gradient-to-br from-rose-950 via-[#120a0e] to-black shadow-[0_0_100px_rgba(244,63,94,0.6)] animate-bounce">
            <h1 className="text-6xl md:text-8xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-400 drop-shadow-[0_5px_15px_rgba(0,0,0,0.8)]">
              ONE HUNDRED
            </h1>
            <h1 className="text-7xl md:text-9xl font-black text-rose-500 tracking-tighter drop-shadow-[0_0_30px_rgba(244,63,94,1)]">
              AND EIGHTY! 🔥
            </h1>
            <p className="text-xl font-bold uppercase tracking-widest text-slate-200 mt-4">
              Wahnsinns-Aufnahme von <span className="text-amber-400">{animatingPlayerName}</span>! 🎯🎯🎯
            </p>
          </div>
        </div>
      )}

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
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-wider">X01 – Professionelles Setup</h1>
              <p className="text-xs text-slate-400 mt-1">Konfiguriere Startscore, Spielmodus (Legs/Sets) und Teilnehmer.</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Startpunkte</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {["170", "301", "501", "701", "901"].map((score) => (
                  <button
                    key={score}
                    onClick={() => setStartScoreOption(score)}
                    className={`py-2.5 rounded-xl font-mono font-bold text-sm border transition-all ${
                      startScoreOption === score
                        ? "bg-rose-600 border-rose-500 text-white shadow-lg"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {score}
                  </button>
                ))}
                <button
                  onClick={() => setStartScoreOption("custom")}
                  className={`py-2.5 rounded-xl font-mono font-bold text-xs border transition-all ${
                    startScoreOption === "custom"
                      ? "bg-rose-600 border-rose-500 text-white shadow-lg"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  Individuell
                </button>
              </div>

              {startScoreOption === "custom" && (
                <div className="pt-2">
                  <input
                    type="number"
                    placeholder="Individueller Startscore (z.B. 1001)"
                    value={customScoreInput}
                    onChange={(e) => setCustomScoreInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}
            </div>

            {/* Spielmodus (Legs/Sets, First to / Best of + Individuelles Dropdown) */}
            <div className="space-y-3 pt-2 border-t border-rose-950/60">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Match-Modus & Distanz</label>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
                  <button
                    onClick={() => setMatchModeType("legs")}
                    className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchModeType === "legs" ? "bg-rose-600 text-white" : "text-slate-400"}`}
                  >
                    Legs
                  </button>
                  <button
                    onClick={() => setMatchModeType("sets")}
                    className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchModeType === "sets" ? "bg-rose-600 text-white" : "text-slate-400"}`}
                  >
                    Sets
                  </button>
                </div>

                <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
                  <button
                    onClick={() => setMatchSubType("firstTo")}
                    className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchSubType === "firstTo" ? "bg-rose-600 text-white" : "text-slate-400"}`}
                  >
                    First to
                  </button>
                  <button
                    onClick={() => setMatchSubType("bestOf")}
                    className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchSubType === "bestOf" ? "bg-rose-600 text-white" : "text-slate-400"}`}
                  >
                    Best of
                  </button>
                </div>
              </div>

              {/* Individuelles Dropdown für Ziel-Anzahl */}
              <div className="flex items-center justify-between bg-slate-900 border border-slate-800 px-4 py-3 rounded-xl">
                <span className="text-xs font-bold text-slate-400 uppercase">
                  Anzahl {matchModeType === "legs" ? "Legs" : "Sets"} ({matchSubType === "firstTo" ? "First to" : "Best of"}):
                </span>
                <select
                  value={targetValue}
                  onChange={(e) => setTargetValue(Number(e.target.value))}
                  className="bg-slate-800 border border-slate-700 text-white font-mono font-bold text-sm px-4 py-2 rounded-lg focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  {Array.from({ length: 25 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>
                      {num} {num === 1 ? (matchModeType === "legs" ? "Leg" : "Set") : (matchModeType === "legs" ? "Legs" : "Sets")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-rose-950/60">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Checkout Modus</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "double", label: "Double Out" },
                  { id: "single", label: "Single Out" },
                  { id: "master", label: "Master Out" },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setOutMode(mode.id as any)}
                    className={`py-2.5 rounded-xl font-bold text-xs border transition-all ${
                      outMode === mode.id
                        ? "bg-rose-600 border-rose-500 text-white shadow-lg"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-rose-950/60">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Teilnehmer ({players.length})</label>
              <div className="space-y-2">
                {players.map((p) => (
                  <div key={p.id} className="flex items-center justify-between bg-slate-900/80 border border-slate-800 px-4 py-3 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-base">{p.isBot ? "🤖" : "🎯"}</span>
                      <div>
                        <p className="font-extrabold text-white text-xs uppercase">{p.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{p.isBot ? `Bot Avg: ${p.botLevel}` : "Lokal"}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => removePlayer(p.id)}
                      className="text-xs text-rose-400 hover:text-rose-300 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20"
                    >
                      Entfernen
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Spieler Name..."
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-rose-500"
                  />
                  <button
                    onClick={addLocalPlayer}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors border border-slate-700"
                  >
                    + Lokal
                  </button>
                </div>

                <div className="flex gap-2 items-center bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-bold whitespace-nowrap">Avg: {newBotLevel}</span>
                  <input
                    type="range"
                    min="30"
                    max="110"
                    step="5"
                    value={newBotLevel}
                    onChange={(e) => setNewBotLevel(Number(e.target.value))}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                  <button
                    onClick={addBotPlayer}
                    className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-3 py-2 rounded-xl transition-colors whitespace-nowrap shadow"
                  >
                    + Bot
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={startGame}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-rose-600 to-emerald-600 text-white font-black uppercase tracking-wider text-sm shadow-2xl hover:opacity-95 transition-all mt-4"
            >
              Match starten 🎯
            </button>
          </div>
        ) : step === "playing" ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {players.map((p, idx) => (
                <div
                  key={p.id}
                  className={`p-4 rounded-2xl border text-center transition-all ${
                    idx === activePlayerIndex
                      ? "bg-rose-950/40 border-rose-500 shadow-xl scale-[1.02]"
                      : "bg-[#120a0e] border-rose-950/60 opacity-80"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase text-slate-400 truncate flex items-center justify-center gap-1">
                    <span>{p.isBot ? "🤖" : "🎯"}</span> {p.name}
                  </p>
                  <p className="text-3xl font-mono font-black text-white mt-1">{p.score}</p>
                  <div className="flex justify-center gap-3 mt-2 text-[10px] font-mono font-bold text-slate-300">
                    <span>Legs: {p.legsWon}</span>
                    <span>Sets: {p.setsWon}</span>
                  </div>
                  {idx === activePlayerIndex && (
                    <span className="inline-block mt-2 text-[9px] font-mono font-bold bg-rose-500 text-white px-2.5 py-0.5 rounded-full animate-pulse">
                      Am Zug
                    </span>
                  )}
                </div>
              ))}
            </div>

            {!players[activePlayerIndex].isBot ? (
              <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-6 space-y-4 shadow-xl text-center">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-mono text-rose-400 font-bold uppercase">
                    {players[activePlayerIndex].name} am Zug (Dart {currentRoundDarts.length + 1}/3)
                  </p>
                  {currentRoundDarts.length > 0 && (
                    <p className="text-xs font-mono text-slate-300">
                      Geworfen: <strong className="text-white">{currentRoundDarts.join(" + ")}</strong>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[26, 41, 45, 60, 81, 100, 140, 180].map((val) => (
                    <button
                      key={val}
                      onClick={() => handleLocalTotalThrow(val)}
                      className="py-3 bg-slate-900 hover:bg-rose-600 border border-slate-800 hover:border-rose-500 rounded-xl font-mono font-bold text-white transition-all shadow text-xs"
                    >
                      Gesamt: {val}
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-rose-950/40 flex gap-2">
                  <input
                    type="number"
                    placeholder="Einzelner Dart (0-60)"
                    id="singleDartInput"
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-rose-500"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const val = parseInt((e.target as HTMLInputElement).value);
                        if (!isNaN(val) && val >= 0 && val <= 60) {
                          handleLocalDartThrow(val, false, false);
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      const inputEl = document.getElementById("singleDartInput") as HTMLInputElement;
                      const val = parseInt(inputEl.value);
                      if (!isNaN(val) && val >= 0 && val <= 60) {
                        handleLocalDartThrow(val, false, false);
                        inputEl.value = "";
                      }
                    }}
                    className="px-6 py-3 bg-rose-600 hover:bg-rose-500 rounded-xl font-bold text-white text-xs transition-all shadow"
                  >
                    Einzelner Dart
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#120a0e] border border-emerald-950/80 rounded-2xl p-6 text-center shadow-xl space-y-3">
                <p className="text-xs font-mono text-emerald-400 font-bold animate-pulse">
                  🤖 Bot am Zug...
                </p>
                <div className="text-lg font-mono font-bold text-white bg-slate-900 border border-slate-800 py-3 rounded-xl">
                  {botLiveThrowText || "Berechne Wurf..."}
                </div>
              </div>
            )}

            <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-5 space-y-2 shadow-xl">
              <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Spielverlauf</h3>
              <div className="max-h-44 overflow-y-auto space-y-1.5 font-mono text-xs pr-1">
                {matchHistory.map((log, idx) => (
                  <div key={idx} className="bg-slate-900/60 border border-slate-800/60 px-3 py-2 rounded-lg text-slate-300">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#120a0e] border border-emerald-950/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-2xl text-center">
            <div className="space-y-2">
              <span className="text-4xl">🏆</span>
              <h2 className="text-3xl font-black text-emerald-400 uppercase tracking-wide">Match beendet!</h2>
              <p className="text-slate-300 text-sm">Der Sieger steht fest und wurde in deiner Statistik gespeichert.</p>
            </div>

            {matchStats && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-rose-950/60 text-left">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Sieger</p>
                  <p className="text-xl font-black text-white mt-1">{matchStats.winnerName}</p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Spieldauer</p>
                  <p className="text-xl font-black text-white mt-1">{matchStats.durationMinutes} Minuten</p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Gesamte Einträge</p>
                  <p className="text-xl font-black text-white mt-1">{matchStats.totalRounds} Aktionen</p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => setStep("setup")}
                className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow uppercase tracking-wider"
              >
                Neues Match spielen
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                className="flex-1 py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl border border-slate-700 uppercase tracking-wider"
              >
                Zurück zum Dashboard
              </button>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
