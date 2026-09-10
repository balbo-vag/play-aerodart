"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import BottomNav from "@/components/BottomNav";

interface Player {
  id: string;
  name: string;
  score: number;
  isBot: boolean;
  botLevel?: number;
  setsWon: number;
  legsWon: number;
  scores60Plus: number;
  scores100Plus: number;
  scores140Plus: number;
  scores180: number;
  shortestLegDarts: number | null;
  totalDartsThrown: number;
  totalScoreSum: number;
  checkoutAttempts: number;
  checkoutSuccesses: number;
}

interface DartThrow {
  multiplier: number;
  segment: number;
  points: number;
  label: string;
}

export default function X01GamePage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  // Setup States
  const [step, setStep] = useState<"setup" | "playing" | "finished">("setup");
  const [startScoreOption, setStartScoreOption] = useState<string>("501");
  const [customScoreInput, setCustomScoreInput] = useState<string>("");
  const [matchModeType, setMatchModeType] = useState<"legs" | "sets">("legs");
  const [matchSubType, setMatchSubType] = useState<"firstTo" | "bestOf">("firstTo");
  const [targetValue, setTargetValue] = useState<number>(3);
  const [outMode, setOutMode] = useState<"double" | "single" | "master">("double");

  // Players
  const [players, setPlayers] = useState<Player[]>([
    {
      id: "1",
      name: "Spieler 1",
      score: 501,
      isBot: false,
      setsWon: 0,
      legsWon: 0,
      scores60Plus: 0,
      scores100Plus: 0,
      scores140Plus: 0,
      scores180: 0,
      shortestLegDarts: null,
      totalDartsThrown: 0,
      totalScoreSum: 0,
      checkoutAttempts: 0,
      checkoutSuccesses: 0,
    },
  ]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newBotLevel, setNewBotLevel] = useState<number>(60);

  // In-Game States
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const [currentRoundDarts, setCurrentRoundDarts] = useState<DartThrow[]>([]);
  const [selectedMultiplier, setSelectedMultiplier] = useState<number>(1);
  const [matchHistory, setMatchHistory] = useState<string[]>([]);
  const [botLiveThrowText, setBotLiveThrowText] = useState("");

  // Animations & Results
  const [show180Animation, setShow180Animation] = useState(false);
  const [animatingPlayerName, setAnimatingPlayerName] = useState("");
  const [finalMatchResult, setFinalMatchResult] = useState<{
    winnerName: string;
    durationMinutes: number;
    totalRounds: number;
    playerSnapshots: Player[];
  } | null>(null);

  // Wenn über URL eine Lobby aufgerufen wird aber noch im Setup
  useEffect(() => {
    if (matchId && matchId !== "new" && step === "setup") {
      // Optional: Lade bestehendes Match aus localStorage wenn vorhanden
      const savedMatches = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const found = savedMatches.find((m: any) => m.matchId === matchId);
      if (found) {
        setFinalMatchResult({
          winnerName: found.winner,
          durationMinutes: found.durationMinutes || 10,
          totalRounds: found.totalRounds || 15,
          playerSnapshots: found.players,
        });
        setStep("finished");
      }
    }
  }, [matchId]);

  const getCheckoutRoute = (score: number): string[] => {
    if (score < 2 || score > 170) return [];
    if (score === 170) return ["T20", "T20", "Bull"];
    if (score === 167) return ["T20", "T19", "Bull"];
    if (score === 164) return ["T20", "T18", "Bull"];
    if (score === 161) return ["T20", "T17", "Bull"];
    if (score === 160) return ["T20", "T20", "D20"];
    if (score === 158) return ["T20", "T20", "D19"];
    if (score === 157) return ["T20", "T19", "D20"];
    if (score === 156) return ["T20", "T20", "D18"];
    if (score === 155) return ["T20", "T19", "D19"];
    if (score === 154) return ["T20", "T18", "D20"];
    if (score === 153) return ["T20", "T19", "D18"];
    if (score === 152) return ["T20", "T20", "D16"];
    if (score === 151) return ["T20", "T17", "D20"];
    if (score === 150) return ["T20", "T18", "D18"];

    if (score <= 40 && score % 2 === 0) {
      return [`D${score / 2}`, "-", "-"];
    }
    if (score === 50) return ["Bull", "-", "-"];
    if (score <= 60 && score % 2 === 0) {
      return [`S${score / 2}`, `D${score / 4}`, "-"];
    }
    if (score === 32) return ["D16", "-", "-"];
    if (score === 36) return ["D18", "-", "-"];
    if (score === 40) return ["D20", "-", "-"];

    return ["T20", `Rest ${score - 60}`, "-"];
  };

  const addLocalPlayer = () => {
    if (!newPlayerName.trim()) return;
    setPlayers([
      ...players,
      {
        id: Date.now().toString(),
        name: newPlayerName.trim(),
        score: startScoreOption === "custom" ? Number(customScoreInput) || 501 : Number(startScoreOption),
        isBot: false,
        setsWon: 0,
        legsWon: 0,
        scores60Plus: 0,
        scores100Plus: 0,
        scores140Plus: 0,
        scores180: 0,
        shortestLegDarts: null,
        totalDartsThrown: 0,
        totalScoreSum: 0,
        checkoutAttempts: 0,
        checkoutSuccesses: 0,
      },
    ]);
    setNewPlayerName("");
  };

  const addBotPlayer = () => {
    setPlayers([
      ...players,
      {
        id: Date.now().toString(),
        name: `Bot (${newBotLevel} Avg)`,
        score: startScoreOption === "custom" ? Number(customScoreInput) || 501 : Number(startScoreOption),
        isBot: true,
        botLevel: newBotLevel,
        setsWon: 0,
        legsWon: 0,
        scores60Plus: 0,
        scores100Plus: 0,
        scores140Plus: 0,
        scores180: 0,
        shortestLegDarts: null,
        totalDartsThrown: 0,
        totalScoreSum: 0,
        checkoutAttempts: 0,
        checkoutSuccesses: 0,
      },
    ]);
  };

  const removePlayer = (id: string) => {
    if (players.length <= 1) return;
    setPlayers(players.filter((p) => p.id !== id));
  };

  const startGame = () => {
    const initialScore = startScoreOption === "custom" ? Number(customScoreInput) || 501 : Number(startScoreOption);
    const resetPlayers = players.map((p) => ({
      ...p,
      score: initialScore,
      setsWon: 0,
      legsWon: 0,
      scores60Plus: 0,
      scores100Plus: 0,
      scores140Plus: 0,
      scores180: 0,
      shortestLegDarts: null,
      totalDartsThrown: 0,
      totalScoreSum: 0,
      checkoutAttempts: 0,
      checkoutSuccesses: 0,
    }));
    setPlayers(resetPlayers);
    setActivePlayerIndex(0);
    setCurrentRoundDarts([]);
    setMatchHistory(["Match gestartet! Viel Erfolg."]);
    
    // Generiere eindeutige Match-ID für die URL
    const randomLobbyId = Math.random().toString(36.substring(2, 10)) + Date.now().toString(36);
    router.replace(`/dashboard/new-game/x01/${randomLobbyId}`);
    setStep("playing");
  };

  // PRÄZISE PRÜFUNG: Liegt ein echter Checkout-Versuch für diesen Wurf vor?
  // Ein Checkout-Versuch liegt vor, wenn das verbleibende Restguthaben im Double-Out mit einem direkten Doppel beendet werden kann (Rest <= 40 und gerade, Bull = 50, oder ein Rest, bei dem man sich im Checkout-Fenster befindet).
  const isCheckoutDartAttempt = (currentScore: number, outRule: string): boolean => {
    if (outRule === "double") {
      if (currentScore <= 40 && currentScore % 2 === 0) return true;
      if (currentScore === 50) return true;
      // Z.B. Rest 52 -> T12 oder D16 -> Kann über Doppel beendet werden wenn man sich stellt, aber echter Checkout-Versuch gilt primär, wenn man auf Doppel wirft (z.B. Rest <= 40 oder exakte Finish-Wege). 
      // Strenges Regelwerk für Darts on Double: Rest <= 40 (und gerade) oder Bull.
      if (currentScore <= 40 && currentScore > 0 && currentScore % 2 === 0) return true;
      if (currentScore === 50) return true;
    } else if (outRule === "single") {
      return currentScore <= 60;
    } else {
      return currentScore <= 170;
    }
    return false;
  };

  const handleDartPadInput = (segment: number) => {
    const multiplier = selectedMultiplier;
    let points = segment * multiplier;
    if (segment === 25) {
      points = multiplier === 2 ? 50 : 25;
    }

    const label = segment === 25 
      ? (multiplier === 2 ? "Bull" : "25") 
      : (multiplier === 3 ? `T${segment}` : multiplier === 2 ? `D${segment}` : `${segment}`);

    const newThrow: DartThrow = { multiplier, segment, points, label };
    const activePlayer = players[activePlayerIndex];

    // PRÜFUNG VOR DEM WURF: War der Spieler vor diesem Dart im Checkout-Bereich?
    if (isCheckoutDartAttempt(activePlayer.score, outMode)) {
      // Wenn der Wurf ein Doppel war oder das Leg beendet
      if (outMode === "double" && multiplier === 2) {
        activePlayer.checkoutAttempts += 1;
      } else if (outMode === "single") {
        activePlayer.checkoutAttempts += 1;
      }
    }

    const updatedDarts = [...currentRoundDarts, newThrow];
    setSelectedMultiplier(1);

    const tempScore = activePlayer.score - points;

    if (tempScore === 0) {
      if (outMode === "double" && multiplier !== 2 && segment !== 25) {
        handleBust("Bust (Kein Double Out)", updatedDarts);
        return;
      }
      // Sieg im Leg!
      activePlayer.score = 0;
      activePlayer.totalDartsThrown += updatedDarts.length;
      activePlayer.totalScoreSum += updatedDarts.reduce((acc, d) => acc + d.points, 0);
      
      // Wenn es ein Double Out war und der treffende Dart ein Doppel war -> Checkout Erfolg
      if (outMode === "double" && (multiplier === 2 || segment === 25)) {
        activePlayer.checkoutSuccesses += 1;
      }

      setPlayers([...players]);
      handleLegWin(updatedDarts.length);
      return;
    } else if (tempScore < 0 || tempScore === 1) {
      handleBust("Bust (Überworfen)", updatedDarts);
      return;
    }

    activePlayer.score = tempScore;
    activePlayer.totalDartsThrown += 1;
    activePlayer.totalScoreSum += points;
    setPlayers([...players]);
    setCurrentRoundDarts(updatedDarts);

    if (updatedDarts.length === 3) {
      finishRound(updatedDarts);
    }
  };

  const handleMiss = () => {
    const activePlayer = players[activePlayerIndex];
    if (isCheckoutDartAttempt(activePlayer.score, outMode) && outMode === "double") {
      activePlayer.checkoutAttempts += 1; // Fehlgeschlagener Versuch auf Doppel
    }

    const newThrow: DartThrow = { multiplier: 1, segment: 0, points: 0, label: "0" };
    const updatedDarts = [...currentRoundDarts, newThrow];
    setCurrentRoundDarts(updatedDarts);
    setSelectedMultiplier(1);

    activePlayer.totalDartsThrown += 1;
    setPlayers([...players]);

    if (updatedDarts.length === 3) {
      finishRound(updatedDarts);
    }
  };

  const handleBust = (reason: string, darts: DartThrow[]) => {
    const activePlayer = players[activePlayerIndex];
    activePlayer.totalDartsThrown += darts.length;
    setMatchHistory([`${activePlayer.name}: ${reason}`, ...matchHistory]);
    setPlayers([...players]);
    setCurrentRoundDarts([]);
    nextPlayer();
  };

  const finishRound = (darts: DartThrow[]) => {
    const activePlayer = players[activePlayerIndex];
    const totalPoints = darts.reduce((acc, d) => acc + d.points, 0);

    if (totalPoints >= 180) {
      activePlayer.scores180 += 1;
      setAnimatingPlayerName(activePlayer.name);
      setShow180Animation(true);
      setTimeout(() => setShow180Animation(false), 3000);
    } else if (totalPoints >= 140) {
      activePlayer.scores140Plus += 1;
    } else if (totalPoints >= 100) {
      activePlayer.scores100Plus += 1;
    } else if (totalPoints >= 60) {
      activePlayer.scores60Plus += 1;
    }

    setMatchHistory([`${activePlayer.name} wirft ${totalPoints} Punkte.`, ...matchHistory]);
    setPlayers([...players]);
    setCurrentRoundDarts([]);
    nextPlayer();
  };

  const nextPlayer = () => {
    setActivePlayerIndex((prev) => (prev + 1) % players.length);
  };

  // SPEICHERT DAS MATCH IN DIE LOCALSTORAGE HISTORY (für Zähler / 10 Matches & Verlauf)
  const saveMatchToLocalStorage = (winner: Player, snapshots: Player[]) => {
    try {
      const existingHistory = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const matchRecord = {
        matchId: matchId || Date.now().toString(),
        date: new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }),
        winner: winner.name,
        startScore: startScoreOption,
        players: snapshots,
        durationMinutes: 12,
        totalRounds: Math.ceil(winner.totalDartsThrown / 3),
      };
      existingHistory.unshift(matchRecord); // Neuester Eintrag oben
      localStorage.setItem("aerodart_match_history", JSON.stringify(existingHistory));
    } catch (e) {
      console.error("Fehler beim Speichern der Match-History", e);
    }
  };

  const handleLegWin = (dartsCount: number) => {
    const activePlayer = players[activePlayerIndex];
    activePlayer.legsWon += 1;
    if (!activePlayer.shortestLegDarts || dartsCount < activePlayer.shortestLegDarts) {
      activePlayer.shortestLegDarts = dartsCount;
    }
    setMatchHistory([`🎉 ${activePlayer.name} gewinnt das Leg!`, ...matchHistory]);
    
    if (activePlayer.legsWon >= targetValue) {
      const resultData = {
        winnerName: activePlayer.name,
        durationMinutes: 12,
        totalRounds: Math.ceil(activePlayer.totalDartsThrown / 3),
        playerSnapshots: [...players],
      };
      setFinalMatchResult(resultData);
      saveMatchToLocalStorage(activePlayer, players);
      setStep("finished");
    } else {
      const initialScore = startScoreOption === "custom" ? Number(customScoreInput) || 501 : Number(startScoreOption);
      players.forEach((p) => (p.score = initialScore));
      setPlayers([...players]);
      setCurrentRoundDarts([]);
    }
  };

  const getPlayerAverage = (p: Player) => {
    if (p.totalDartsThrown === 0) return "0.00";
    return ((p.totalScoreSum / p.totalDartsThrown) * 3).toFixed(2);
  };

  const getCheckoutPercentage = (p: Player) => {
    if (p.checkoutAttempts === 0) return "0%";
    return `${Math.round((p.checkoutSuccesses / p.checkoutAttempts) * 100)}%`;
  };

  useEffect(() => {
    if (step === "playing" && players[activePlayerIndex]?.isBot) {
      setBotLiveThrowText("Denkt nach...");
      const timer = setTimeout(() => {
        const bot = players[activePlayerIndex];
        const botPoints = bot.botLevel ? Math.floor(Math.random() * (bot.botLevel * 0.8) + 20) : 45;
        
        if (bot.score <= 40) {
          bot.checkoutAttempts += 1;
        }

        const tempScore = bot.score - botPoints;
        bot.totalDartsThrown += 3;
        bot.totalScoreSum += botPoints;

        if (tempScore === 0) {
          bot.score = 0;
          bot.checkoutSuccesses += 1;
          setMatchHistory([`🤖 ${bot.name} wirft ${botPoints} Punkte und checkt aus!`, ...matchHistory]);
          setPlayers([...players]);
          handleLegWin(3);
        } else if (tempScore < 0 || tempScore === 1) {
          setMatchHistory([`🤖 ${bot.name} wirft ${botPoints} Punkte (Bust).`, ...matchHistory]);
          setPlayers([...players]);
          nextPlayer();
        } else {
          bot.score = tempScore;
          setMatchHistory([`🤖 ${bot.name} wirft ${botPoints} Punkte.`, ...matchHistory]);
          setPlayers([...players]);
          nextPlayer();
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [activePlayerIndex, step]);

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28 relative overflow-hidden">
      {show180Animation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="text-center space-y-4 p-8 border-4 border-rose-500 rounded-3xl bg-gradient-to-br from-rose-950 via-[#120a0e] to-black shadow-[0_0_100px_rgba(244,63,94,0.6)] animate-bounce">
            <h1 className="text-6xl md:text-8xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-400">
              ONE HUNDRED
            </h1>
            <h1 className="text-7xl md:text-9xl font-black text-rose-500 tracking-tighter">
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

      <main className="max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-6">
        {step === "setup" ? (
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-wider">X01 – Professionelles Setup</h1>
              <p className="text-xs text-slate-400 mt-1">Wähle deinen Startscore. Nur bei 501 fließen deine Daten in die Profil-Statistiken ein!</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Startpunkte</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {["170", "301", "501", "701", "901"].map((score) => {
                  const is501 = score === "501";
                  const isSelected = startScoreOption === score;

                  return (
                    <div key={score} className="relative">
                      {/* STATS AVAILABLE RAHMEN NUR BEI 501 */}
                      {is501 && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 bg-emerald-500 text-black font-black text-[9px] px-2 py-0.5 rounded-full uppercase tracking-tighter whitespace-nowrap shadow border border-emerald-300">
                          STATS AVAILABLE
                        </div>
                      )}
                      <button
                        onClick={() => setStartScoreOption(score)}
                        className={`w-full py-3 rounded-xl font-mono font-bold text-sm border transition-all ${
                          is501
                            ? isSelected
                              ? "bg-emerald-600 border-emerald-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.5)] ring-2 ring-emerald-400"
                              : "bg-slate-900 border-emerald-500/70 text-emerald-400 hover:border-emerald-400"
                            : isSelected
                            ? "bg-rose-600 border-rose-500 text-white shadow-lg"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {score}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setStartScoreOption("custom")}
                  className={`w-full py-2.5 rounded-xl font-mono font-bold text-xs border transition-all ${startScoreOption === "custom" ? "bg-rose-600 border-rose-500 text-white shadow-lg" : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"}`}
                >
                  Individueller Startscore
                </button>
              </div>

              {startScoreOption === "custom" && (
                <div className="pt-2">
                  <input
                    type="number"
                    placeholder="Zahl eingeben (z.B. 1001)"
                    value={customScoreInput}
                    onChange={(e) => setCustomScoreInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t border-rose-950/60">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Match-Modus & Distanz</label>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
                  <button onClick={() => setMatchModeType("legs")} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchModeType === "legs" ? "bg-rose-600 text-white" : "text-slate-400"}`}>Legs</button>
                  <button onClick={() => setMatchModeType("sets")} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchModeType === "sets" ? "bg-rose-600 text-white" : "text-slate-400"}`}>Sets</button>
                </div>

                <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
                  <button onClick={() => setMatchSubType("firstTo")} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchSubType === "firstTo" ? "bg-rose-600 text-white" : "text-slate-400"}`}>First to</button>
                  <button onClick={() => setMatchSubType("bestOf")} className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all ${matchSubType === "bestOf" ? "bg-rose-600 text-white" : "text-slate-400"}`}>Best of</button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-900 border border-slate-800 px-4 py-3 rounded-xl">
                <span className="text-xs font-bold text-slate-400 uppercase">
                  Anzahl {matchModeType === "legs" ? "Legs" : "Sets"}:
                </span>
                <select
                  value={targetValue}
                  onChange={(e) => setTargetValue(Number(e.target.value))}
                  className="bg-slate-800 border border-slate-700 text-white font-mono font-bold text-sm px-4 py-2 rounded-lg focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  {Array.from({ length: 25 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>{num}</option>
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
                    className={`py-2.5 rounded-xl font-bold text-xs border transition-all ${outMode === mode.id ? "bg-rose-600 border-rose-500 text-white shadow-lg" : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"}`}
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
                    <button onClick={() => removePlayer(p.id)} className="text-xs text-rose-400 hover:text-rose-300 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20">Entfernen</button>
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
                  <button onClick={addLocalPlayer} className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2 rounded-xl border border-slate-700">+ Lokal</button>
                </div>

                <div className="flex gap-2 items-center bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-bold whitespace-nowrap">Avg: {newBotLevel}</span>
                  <input type="range" min="30" max="110" step="5" value={newBotLevel} onChange={(e) => setNewBotLevel(Number(e.target.value))} className="w-full accent-rose-500 cursor-pointer" />
                  <button onClick={addBotPlayer} className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-3 py-2 rounded-xl whitespace-nowrap shadow">+ Bot</button>
                </div>
              </div>
            </div>

            <button onClick={startGame} className="w-full py-4 rounded-xl bg-gradient-to-r from-rose-600 to-emerald-600 text-white font-black uppercase tracking-wider text-sm shadow-2xl hover:opacity-95 transition-all mt-4">
              Match starten (Eindeutige Lobby-URL generieren) 🎯
            </button>
          </div>
        ) : step === "playing" ? (
          <div className="space-y-6">
            <div className={`grid gap-4 ${players.length === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
              {players.map((p, idx) => {
                const isActive = idx === activePlayerIndex;
                const isCheckoutReady = isActive && p.score <= 170 && currentRoundDarts.length === 0;
                const checkoutRoute = isCheckoutReady ? getCheckoutRoute(p.score) : [];

                return (
                  <div
                    key={p.id}
                    className={`p-6 rounded-3xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                      isActive
                        ? "bg-gradient-to-b from-rose-950/70 via-[#160b11] to-black border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.25)] scale-[1.01]"
                        : "bg-[#120a0e] border-rose-950/60 opacity-85"
                    }`}
                  >
                    {isActive && (
                      <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 animate-pulse" />
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{p.isBot ? "🤖" : "🎯"}</span>
                        <div>
                          <p className="font-black text-white text-sm uppercase tracking-wide">{p.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{p.isBot ? `Bot-Niveau: ${p.botLevel} Avg` : "Lokaler Spieler"}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 text-xs font-mono font-bold bg-black/40 border border-slate-800 px-3 py-1.5 rounded-xl">
                        <span className="text-amber-400">Sets: {p.setsWon}</span>
                        <span className="text-slate-600">|</span>
                        <span className="text-emerald-400">Legs: {p.legsWon}</span>
                      </div>
                    </div>

                    <div className="my-5 text-center">
                      <p className={`font-mono font-black tracking-tighter text-white ${players.length === 2 ? "text-7xl md:text-8xl" : "text-5xl"}`}>
                        {p.score}
                      </p>
                      {isActive && (
                        <span className="inline-block mt-2 text-[10px] font-mono font-bold bg-rose-600 text-white px-3 py-1 rounded-full uppercase tracking-wider animate-bounce shadow">
                          Am Zug...
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {[0, 1, 2].map((dartIdx) => {
                        let tileText = "-";
                        let isYellowCheckout = false;

                        if (isActive) {
                          if (currentRoundDarts.length > dartIdx) {
                            tileText = currentRoundDarts[dartIdx].label;
                          } else if (isCheckoutReady && checkoutRoute[dartIdx]) {
                            tileText = checkoutRoute[dartIdx];
                            isYellowCheckout = true;
                          }
                        }

                        return (
                          <div
                            key={dartIdx}
                            className={`bg-black/60 border rounded-xl py-2.5 text-center font-mono font-bold text-xs transition-all shadow-inner ${
                              isYellowCheckout
                                ? "border-amber-400/80 text-amber-300 bg-amber-950/20 animate-pulse"
                                : tileText !== "-"
                                ? "border-rose-500/50 text-white bg-rose-950/20"
                                : "border-slate-800/80 text-slate-600"
                            }`}
                          >
                            <span className="text-[9px] block text-slate-500 uppercase tracking-tighter">Dart {dartIdx + 1}</span>
                            <span className="text-sm font-black">{tileText}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="bg-black/50 border border-slate-800/80 rounded-2xl p-3 grid grid-cols-4 gap-2 text-center font-mono">
                      <div>
                        <p className="text-[9px] text-slate-500 uppercase">Avg</p>
                        <p className="text-xs font-bold text-white">{getPlayerAverage(p)}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-500 uppercase">Checkout</p>
                        <p className="text-xs font-bold text-emerald-400">{getCheckoutPercentage(p)}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-500 uppercase">180er</p>
                        <p className="text-xs font-bold text-amber-400">{p.scores180}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-500 uppercase">Best Leg</p>
                        <p className="text-xs font-bold text-rose-400">{p.shortestLegDarts ? `${p.shortestLegDarts} D` : "-"}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {!players[activePlayerIndex].isBot ? (
              <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-6 space-y-5 shadow-xl">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-mono text-rose-400 font-bold uppercase">
                    {players[activePlayerIndex].name} • Dart {currentRoundDarts.length + 1}/3 einwerfen
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { mult: 1, label: "Single (1x)", color: "border-slate-700 bg-slate-900 text-slate-200" },
                    { mult: 2, label: "Double (2x)", color: "border-amber-500/80 bg-amber-950/30 text-amber-400" },
                    { mult: 3, label: "Triple (3x)", color: "border-rose-500/80 bg-rose-950/30 text-rose-400" },
                  ].map((m) => (
                    <button
                      key={m.mult}
                      onClick={() => setSelectedMultiplier(m.mult)}
                      className={`py-3 rounded-xl font-black text-xs uppercase tracking-wider border transition-all shadow ${
                        selectedMultiplier === m.mult
                          ? "bg-rose-600 border-rose-400 text-white shadow-[0_0_15px_rgba(244,63,94,0.4)] scale-105"
                          : m.color
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => handleDartPadInput(num)}
                      className="py-3 bg-slate-900 hover:bg-rose-600/80 border border-slate-800 hover:border-rose-500 rounded-xl font-mono font-black text-sm text-white transition-all shadow active:scale-95"
                    >
                      {selectedMultiplier === 2 ? `D${num}` : selectedMultiplier === 3 ? `T${num}` : num}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3 pt-1">
                  <button
                    onClick={() => handleDartPadInput(25)}
                    className="py-3 bg-slate-900 hover:bg-emerald-600 border border-slate-800 rounded-xl font-mono font-bold text-xs text-emerald-400 hover:text-white transition-all shadow"
                  >
                    {selectedMultiplier === 2 ? "Bullseye (D-Bull / 50)" : "Outer Bull (S-Bull / 25)"}
                  </button>
                  <button
                    onClick={handleMiss}
                    className="py-3 bg-slate-900 hover:bg-rose-950 border border-slate-800 rounded-xl font-mono font-bold text-xs text-rose-400 transition-all shadow"
                  >
                    0 Punkte (Miss)
                  </button>
                  <button
                    onClick={() => {
                      if (currentRoundDarts.length > 0) {
                        const last = currentRoundDarts[currentRoundDarts.length - 1];
                        setCurrentRoundDarts(currentRoundDarts.slice(0, -1));
                        players[activePlayerIndex].score += last.points;
                        setPlayers([...players]);
                      }
                    }}
                    className="py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl font-mono font-bold text-xs text-slate-400 transition-all shadow"
                  >
                    ⌫ Letzten Dart löschen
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
              <div className="max-h-40 overflow-y-auto space-y-1.5 font-mono text-xs pr-1">
                {matchHistory.map((log, idx) => (
                  <div key={idx} className="bg-slate-900/60 border border-slate-800/60 px-3 py-2 rounded-lg text-slate-300">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#120a0e] border border-emerald-950/80 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
            <div className="text-center space-y-2">
              <span className="text-5xl">🏆</span>
              <h2 className="text-3xl font-black text-emerald-400 uppercase tracking-wider">Match beendet & gespeichert!</h2>
              <p className="text-slate-300 text-xs">Dein Spiel wurde erfolgreich archiviert. Du findest es nun in der Match-History.</p>
            </div>

            {finalMatchResult && (
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Gewinner des Matches</p>
                  <p className="text-2xl font-black text-amber-400 mt-1 uppercase">{finalMatchResult.winnerName} 👑</p>
                  <div className="flex justify-center gap-6 mt-3 text-xs font-mono text-slate-300">
                    <span>Spieldauer: <strong>{finalMatchResult.durationMinutes} Min</strong></span>
                    <span>Aktionen: <strong>{finalMatchResult.totalRounds}</strong></span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Statistik-Vergleich</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-rose-950/80 text-slate-400">
                          <th className="py-3 px-3">Spieler</th>
                          <th className="py-3 px-3 text-center">Match-Avg</th>
                          <th className="py-3 px-3 text-center">Checkout %</th>
                          <th className="py-3 px-3 text-center">60+</th>
                          <th className="py-3 px-3 text-center">100+</th>
                          <th className="py-3 px-3 text-center">140+</th>
                          <th className="py-3 px-3 text-center">180</th>
                          <th className="py-3 px-3 text-center">Best Leg</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {finalMatchResult.playerSnapshots.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-900/50">
                            <td className="py-3 px-3 font-bold text-white uppercase">{p.name}</td>
                            <td className="py-3 px-3 text-center text-rose-400 font-bold">{getPlayerAverage(p)}</td>
                            <td className="py-3 px-3 text-center text-emerald-400">{getCheckoutPercentage(p)}</td>
                            <td className="py-3 px-3 text-center">{p.scores60Plus}</td>
                            <td className="py-3 px-3 text-center">{p.scores100Plus}</td>
                            <td className="py-3 px-3 text-center">{p.scores140Plus}</td>
                            <td className="py-3 px-3 text-center text-amber-400 font-bold">{p.scores180}</td>
                            <td className="py-3 px-3 text-center text-slate-300">{p.shortestLegDarts ? `${p.shortestLegDarts} D` : "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => setStep("setup")}
                className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow uppercase tracking-wider transition-all"
              >
                Weiteres Match spielen
              </button>
              <button
                onClick={() => router.push("/dashboard/matches")}
                className="flex-1 py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl border border-slate-700 uppercase tracking-wider transition-all"
              >
                Zur Match-History
              </button>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
