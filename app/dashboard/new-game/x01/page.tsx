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
  // Live Statistiken
  totalPointsThrown: number;
  totalDartsThrown: number;
  checkoutAttempts: number;
  checkoutSuccesses: number;
  scores60Plus: number;
  scores100Plus: number;
  scores140Plus: number;
  scores180: number;
  shortestLegDarts: number | null;
  currentLegDarts: number;
}

export default function X01GamePage() {
  const router = useRouter();

  // --- SETUP STATE ---
  const [startScoreOption, setStartScoreOption] = useState<string>("501");
  const [customScoreInput, setCustomScoreInput] = useState<string>("501");
  const [outMode, setOutMode] = useState<"double" | "single" | "master">("double");
  
  const [matchModeType, setMatchModeType] = useState<"legs" | "sets">("legs");
  const [matchSubType, setMatchSubType] = useState<"firstTo" | "bestOf">("firstTo");
  const [targetValue, setTargetValue] = useState<number>(3);

  const [players, setPlayers] = useState<Player[]>([
    { 
      id: "1", name: "Du", isBot: false, score: 501, legsWon: 0, setsWon: 0,
      totalPointsThrown: 0, totalDartsThrown: 0, checkoutAttempts: 0, checkoutSuccesses: 0,
      scores60Plus: 0, scores100Plus: 0, scores140Plus: 0, scores180: 0, shortestLegDarts: null, currentLegDarts: 0
    },
    { 
      id: "2", name: "Bot Pro", isBot: true, botLevel: 60, score: 501, legsWon: 0, setsWon: 0,
      totalPointsThrown: 0, totalDartsThrown: 0, checkoutAttempts: 0, checkoutSuccesses: 0,
      scores60Plus: 0, scores100Plus: 0, scores140Plus: 0, scores180: 0, shortestLegDarts: null, currentLegDarts: 0
    },
  ]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newBotLevel, setNewBotLevel] = useState<number>(50);

  // --- LIVE SPIEL STATE ---
  const [step, setStep] = useState<"setup" | "playing" | "summary">("setup");
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  
  const [currentRoundDarts, setCurrentRoundDarts] = useState<{ label: string; points: number; isDouble: boolean; isTriple: boolean; isBull: boolean }[]>([]);
  
  // DART PAD MODI (Single, Double, Triple)
  const [selectedMultiplier, setSelectedMultiplier] = useState<1 | 2 | 3>(1);

  const [botLiveThrowText, setBotLiveThrowText] = useState<string>("");
  const [matchHistory, setMatchHistory] = useState<string[]>([]);
  
  const [show180Animation, setShow180Animation] = useState<boolean>(false);
  const [animatingPlayerName, setAnimatingPlayerName] = useState<string>("");
  const [finalMatchResult, setFinalMatchResult] = useState<{
    winnerName: string;
    totalRounds: number;
    durationMinutes: number;
    playerSnapshots: Player[];
  } | null>(null);

  const startTimeRef = useRef<number>(0);
  const botTurnInProgressRef = useRef<boolean>(false);

  const addLocalPlayer = () => {
    if (!newPlayerName.trim()) return;
    const finalScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
    setPlayers([...players, { 
      id: Date.now().toString(), name: newPlayerName.trim(), isBot: false, score: finalScore, legsWon: 0, setsWon: 0,
      totalPointsThrown: 0, totalDartsThrown: 0, checkoutAttempts: 0, checkoutSuccesses: 0,
      scores60Plus: 0, scores100Plus: 0, scores140Plus: 0, scores180: 0, shortestLegDarts: null, currentLegDarts: 0
    }]);
    setNewPlayerName("");
  };

  const addBotPlayer = () => {
    const finalScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
    setPlayers([...players, { 
      id: Date.now().toString(), name: `Bot (${newBotLevel} Avg)`, isBot: true, botLevel: newBotLevel, score: finalScore, legsWon: 0, setsWon: 0,
      totalPointsThrown: 0, totalDartsThrown: 0, checkoutAttempts: 0, checkoutSuccesses: 0,
      scores60Plus: 0, scores100Plus: 0, scores140Plus: 0, scores180: 0, shortestLegDarts: null, currentLegDarts: 0
    }]);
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

    const initializedPlayers = players.map(p => ({ 
      ...p, score: finalScore, legsWon: 0, setsWon: 0,
      totalPointsThrown: 0, totalDartsThrown: 0, checkoutAttempts: 0, checkoutSuccesses: 0,
      scores60Plus: 0, scores100Plus: 0, scores140Plus: 0, scores180: 0, shortestLegDarts: null, currentLegDarts: 0
    }));
    setPlayers(initializedPlayers);
    setActivePlayerIndex(0);
    setCurrentRoundDarts([]);
    setSelectedMultiplier(1);
    botTurnInProgressRef.current = false;
    startTimeRef.current = Date.now();
    setStep("playing");
    setMatchHistory([`🎯 X01 Match gestartet (${matchSubType === "firstTo" ? "First to" : "Best of"} ${targetValue} ${matchModeType}, ${outMode.toUpperCase()} OUT)`]);
  };

  const trigger180Effect = (playerName: string) => {
    setAnimatingPlayerName(playerName);
    setShow180Animation(true);
    setTimeout(() => setShow180Animation(false), 3500);
  };

  // --- CHECKOUT FINDER LOGIK ---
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

    // Standard-Checkouts für gängige Bereiche (vereinfacht & treffsicher für 2-Dart/3-Dart)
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

    let first = score > 60 ? "T20" : `S${Math.min(score - 40, 20)}`;
    let remainderAfterFirst = score - (first.startsWith("T") ? 60 : first.startsWith("S") ? parseInt(first.substring(1)) : 20);
    if (remainderAfterFirst <= 40 && remainderAfterFirst % 2 === 0) {
      return [first, `D${remainderAfterFirst / 2}`, "-", "-"]; // Korrigiert auf 3 Elemente
    }

    return ["-", "-", "-"];
  };

    // Standard-Checkouts für gängige Bereiche (vereinfacht & treffsicher für 2-Dart/3-Dart)
    if (score <= 40 && score % 2 === 0) {
      return [`D${score / 2}`, "-", "-"];
    }
    if (score === 50) return ["Bull", "-", "-"];
    if (score <= 60 && score % 2 === 0) {
      return [`S${score / 2}`, `D${score / 4}`, "-"] // z.B. 40 = S20 D10 etc.
    }

    // Wenn Rest z.B. 32 ist
    if (score === 32) return ["D16", "-", "-"];
    if (score === 36) return ["D18", "-", "-"];
    if (score === 40) return ["D20", "-", "-"];

    // Fallback für einfache Reste mit Standard-Checkout (z.B. Rest 68 -> T20 D4)
    let first = score > 60 ? "T20" : `S${Math.min(score - 40, 20)}`;
    let remainderAfterFirst = score - (first.startsWith("T") ? 60 : first.startsWith("S") ? parseInt(first.substring(1)) : 20);
    if (remainderAfterFirst <= 40 && remainderAfterFirst % 2 === 0) {
      return [first, `D${remainderAfterFirst / 2}`, "-"];
    }

    return ["-", "-", "-"];
  };

  const isValidCheckout = (remainingAfterThrow: number, isDoubleSegment: boolean, isBullseye: boolean): boolean => {
    if (remainingAfterThrow !== 0) return false;
    if (outMode === "single") return true;
    if (outMode === "double") return isDoubleSegment || isBullseye; 
    if (outMode === "master") return isDoubleSegment || isBullseye || selectedMultiplier === 3;
    return false;
  };

  const recordTurnStats = (player: Player, points: number, dartsCount: number, isCheckoutAttempt: boolean, isSuccessfulCheckout: boolean) => {
    player.totalPointsThrown += points;
    player.totalDartsThrown += dartsCount;
    player.currentLegDarts += dartsCount;

    if (isCheckoutAttempt) {
      player.checkoutAttempts += 1;
      if (isSuccessfulCheckout) {
        player.checkoutSuccesses += 1;
      }
    }

    const roundSum = currentRoundDarts.reduce((acc, d) => acc + d.points, 0) + points;
    if (roundSum >= 180) {
      player.scores180 += 1;
      trigger180Effect(player.name);
    } else if (roundSum >= 140) {
      player.scores140Plus += 1;
    } else if (roundSum >= 100) {
      player.scores100Plus += 1;
    } else if (roundSum >= 60) {
      player.scores60Plus += 1;
    }
  };

  // --- KERN-LOGIK FÜR DIE DART-EINGABE ---
  const handleDartPadInput = (baseValue: number) => {
    if (step !== "playing" || botTurnInProgressRef.current) return;
    const currentPlayer = players[activePlayerIndex];
    if (currentPlayer.isBot) return;

    const isDouble = selectedMultiplier === 2;
    const isTriple = selectedMultiplier === 3;
    const isBull = baseValue === 25;

    let actualPoints = baseValue * selectedMultiplier;
    if (baseValue === 25 && selectedMultiplier === 2) {
      actualPoints = 50; 
    }

    let label = "";
    if (baseValue === 0) {
      label = "0 (Miss)";
      actualPoints = 0;
    } else if (isBull) {
      label = actualPoints === 50 ? "Bull" : "S-Bull";
    } else if (isTriple) {
      label = `T${baseValue}`;
    } else if (isDouble) {
      label = `D${baseValue}`;
    } else {
      label = `S${baseValue}`;
    }

    const newDartsList = [...currentRoundDarts, { label, points: actualPoints, isDouble: isDouble || (baseValue === 25 && actualPoints === 50), isTriple, isBull }];
    setCurrentRoundDarts(newDartsList);
    setSelectedMultiplier(1);

    const currentScore = currentPlayer.score;
    const tempScore = currentScore - actualPoints;
    const isCheckoutChance = currentScore <= 170;

    const isDoubleSegment = isDouble || (baseValue === 25 && actualPoints === 50);
    if (tempScore < 0 || tempScore === 1 || (tempScore === 0 && !isValidCheckout(tempScore, isDoubleSegment, baseValue === 25 && actualPoints === 50))) {
      setMatchHistory(prev => [`❌ ${currentPlayer.name} hat sich überworfen mit ${label}! (Rest: ${currentScore})`, ...prev]);
      recordTurnStats(currentPlayer, 0, newDartsList.length, isCheckoutChance, false);
      finishPlayerTurn(currentScore);
      return;
    }

    if (tempScore === 0) {
      recordTurnStats(currentPlayer, actualPoints, newDartsList.length, isCheckoutChance, true);
      checkLegWin(currentPlayer, tempScore);
      return;
    }

    if (newDartsList.length === 3) {
      const roundSum = newDartsList.reduce((acc, d) => acc + d.points, 0);
      recordTurnStats(currentPlayer, roundSum, 3, isCheckoutChance, false);
      finishPlayerTurn(tempScore);
    } else {
      currentPlayer.score = tempScore;
      setPlayers([...players]);
    }
  };

  const handleMiss = () => {
    handleDartPadInput(0);
  };

  const checkLegWin = (winningPlayer: Player, newScore: number) => {
    winningPlayer.score = newScore;
    
    if (winningPlayer.shortestLegDarts === null || winningPlayer.currentLegDarts < winningPlayer.shortestLegDarts) {
      winningPlayer.shortestLegDarts = winningPlayer.currentLegDarts;
    }

    setMatchHistory(prev => [
      `🎯 ${winningPlayer.name} checkt aus!`,
      `🏁 ${winningPlayer.name} gewinnt das Leg in ${winningPlayer.currentLegDarts} Darts!`,
      ...prev
    ]);

    winningPlayer.legsWon += 1;
    let matchWon = false;

    if (matchModeType === "legs") {
      if (matchSubType === "firstTo") {
        if (winningPlayer.legsWon >= targetValue) matchWon = true;
      } else {
        const requiredLegs = Math.floor(targetValue / 2) + 1;
        if (winningPlayer.legsWon >= requiredLegs) matchWon = true;
      }
    } else {
      const legsNeededForSet = 3; 
      if (winningPlayer.legsWon >= legsNeededForSet) {
        winningPlayer.setsWon += 1;
        winningPlayer.legsWon = 0;
        players.forEach(p => p.legsWon = 0);

        setMatchHistory(prev => [`📦 ${winningPlayer.name} gewinnt das Set! (Stand: ${winningPlayer.setsWon} Sets)`, ...prev]);

        if (matchSubType === "firstTo") {
          if (winningPlayer.setsWon >= targetValue) matchWon = true;
        } else {
          const requiredSets = Math.floor(targetValue / 2) + 1;
          if (winningPlayer.setsWon >= requiredSets) matchWon = true;
        }
      }
    }

    if (matchWon) {
      finalizeMatch(winningPlayer.name);
    } else {
      const baseScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
      players.forEach(p => {
        p.score = baseScore;
        p.currentLegDarts = 0;
      });
      setPlayers([...players]);
      setCurrentRoundDarts([]);
      botTurnInProgressRef.current = false;
      
      let nextIndex = (activePlayerIndex + 1) % players.length;
      setActivePlayerIndex(nextIndex);

      const nextPlayer = players[nextIndex];
      if (nextPlayer.isBot) {
        setTimeout(() => executeBotLiveTurn(nextPlayer, nextIndex), 800);
      }
    }
  };

  const finishPlayerTurn = (restScore: number) => {
    const currentPlayer = players[activePlayerIndex];
    currentPlayer.score = restScore;
    currentPlayer.currentLegDarts = 0;

    setMatchHistory(prev => [
      `🎯 ${currentPlayer.name} beendet Aufnahme. Rest: ${restScore}`,
      ...prev
    ]);
    setPlayers([...players]);
    moveToNextPlayer();
  };

  const moveToNextPlayer = () => {
    setCurrentRoundDarts([]);
    setSelectedMultiplier(1);
    let nextIndex = (activePlayerIndex + 1) % players.length;
    setActivePlayerIndex(nextIndex);

    const nextPlayer = players[nextIndex];
    if (nextPlayer.isBot && step === "playing") {
      executeBotLiveTurn(nextPlayer, nextIndex);
    }
  };

  const executeBotLiveTurn = (bot: Player, botIndex: number) => {
    if (step !== "playing" || botTurnInProgressRef.current) return;
    botTurnInProgressRef.current = true;

    let avg = bot.botLevel || 50;
    let singleDartAvg = avg / 3;
    let currentBotScore = bot.score;
    let botRoundPoints = 0;
    let dartStep = 0;

    const throwNextBotDart = () => {
      if (step !== "playing") {
        botTurnInProgressRef.current = false;
        return;
      }

      if (dartStep >= 3 || currentBotScore === 0) {
        setBotLiveThrowText("");
        let updatedPlayers = [...players];
        updatedPlayers[botIndex].score = currentBotScore;
        setPlayers(updatedPlayers);

        const isCheckoutChance = currentBotScore <= 170;
        const isCheckoutSuccess = currentBotScore === 0;

        recordTurnStats(bot, botRoundPoints, dartStep, isCheckoutChance, isCheckoutSuccess);

        setMatchHistory(prev => [`🤖 ${bot.name} wirft ${botRoundPoints} Pkt. Rest: ${currentBotScore}`, ...prev]);

        if (currentBotScore === 0) {
          botTurnInProgressRef.current = false;
          checkLegWin(bot, currentBotScore);
          return;
        }

        botTurnInProgressRef.current = false;
        let nextIndex = (botIndex + 1) % players.length;
        setActivePlayerIndex(nextIndex);
        
        if (players[nextIndex].isBot && step === "playing") {
          setTimeout(() => executeBotLiveTurn(players[nextIndex], nextIndex), 800);
        }
        return;
      }

      let randomVal = Math.round(singleDartAvg + (Math.random() * 16 - 8));
      if (randomVal < 0) randomVal = 0;
      if (randomVal > 60) randomVal = 60;

      let tempScore = currentBotScore - randomVal;
      if (tempScore < 0 || tempScore === 1) {
        setBotLiveThrowText(`❌ ${bot.name} wirft ${randomVal} (Überworfen!)`);
        setTimeout(() => {
          setBotLiveThrowText("");
          recordTurnStats(bot, 0, dartStep + 1, false, false);
          botTurnInProgressRef.current = false;
          
          let nextIndex = (botIndex + 1) % players.length;
          setActivePlayerIndex(nextIndex);
          if (players[nextIndex].isBot && step === "playing") {
            setTimeout(() => executeBotLiveTurn(players[nextIndex], nextIndex), 800);
          }
        }, 1000);
        return;
      }

      currentBotScore = tempScore;
      botRoundPoints += randomVal;
      setBotLiveThrowText(`🤖 ${bot.name} wirft Dart ${dartStep + 1}: ${randomVal} (Rest: ${currentBotScore})`);

      players[botIndex].score = currentBotScore;
      setPlayers([...players]);

      dartStep++;
      setTimeout(throwNextBotDart, 800);
    };

    setTimeout(throwNextBotDart, 500);
  };

  const finalizeMatch = (winnerName: string) => {
    botTurnInProgressRef.current = false;
    const durationMin = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 60000));
    
    const resultData = {
      winnerName,
      totalRounds: matchHistory.length,
      durationMinutes: durationMin,
      playerSnapshots: [...players],
    };

    setFinalMatchResult(resultData);
    setStep("summary");

    try {
      const existingStatsRaw = localStorage.getItem("aerodart_user_stats");
      let stats = existingStatsRaw ? JSON.parse(existingStatsRaw) : { 
        totalMatches: 0, 
        totalWins: 0, 
        total180s: 0,
        history: [] 
      };
      
      stats.totalMatches += 1;
      const localPlayer = players.find(p => !p.isBot);
      const userWon = winnerName === (localPlayer?.name || "Du");

      if (userWon) stats.totalWins += 1;
      if (localPlayer) stats.total180s = (stats.total180s || 0) + localPlayer.scores180;
      
      stats.history.unshift({
        mode: `X01 (${startScoreOption}) - ${matchSubType === "firstTo" ? "First to" : "Best of"} ${targetValue} ${matchModeType}`,
        winner: winnerName,
        date: new Date().toLocaleDateString(),
        duration: `${durationMin} Min`,
        won: userWon
      });

      localStorage.setItem("aerodart_user_stats", JSON.stringify(stats));
    } catch (err) {
      console.error("Fehler beim Speichern der Account-Statistik:", err);
    }
  };

  const getPlayerAverage = (p: Player) => {
    if (p.totalDartsThrown === 0) return "0.00";
    return ((p.totalPointsThrown / p.totalDartsThrown) * 3).toFixed(2);
  };

  const getCheckoutPercentage = (p: Player) => {
    if (p.checkoutAttempts === 0) return "0.0%";
    return `${Math.round((p.checkoutSuccesses / p.checkoutAttempts) * 100)}%`;
  };

  useEffect(() => {
    if (step === "playing" && players[activePlayerIndex].isBot && !botTurnInProgressRef.current) {
      executeBotLiveTurn(players[activePlayerIndex], activePlayerIndex);
    }
  }, [step, activePlayerIndex]);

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
              <p className="text-xs text-slate-400 mt-1">Konfiguriere Startscore, Spielmodus (Legs/Sets) und Teilnehmer.</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Startpunkte</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {["170", "301", "501", "701", "901"].map((score) => (
                  <button
                    key={score}
                    onClick={() => setStartScoreOption(score)}
                    className={`py-2.5 rounded-xl font-mono font-bold text-sm border transition-all ${startScoreOption === score ? "bg-rose-600 border-rose-500 text-white shadow-lg" : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"}`}
                  >
                    {score}
                  </button>
                ))}
                <button
                  onClick={() => setStartScoreOption("custom")}
                  className={`py-2.5 rounded-xl font-mono font-bold text-xs border transition-all ${startScoreOption === "custom" ? "bg-rose-600 border-rose-500 text-white shadow-lg" : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"}`}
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
              Match starten 🎯
            </button>
          </div>
        ) : step === "playing" ? (
          <div className="space-y-6">
            
            {/* SPIELER HEAD-TO-HEAD LAYOUT */}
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

                    {/* DREI KACHELN UNTER DEM PUNKTE KASTEN (Live Wurf oder Checkout-Weg in Gelb) */}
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
                        } else {
                          // Falls nicht am Zug, leer oder Strich
                          tileText = "-";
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

            {/* --- ECHTES DART PAD (SINGLE, DOUBLE, TRIPLE + SEGMENTE) --- */}
            {!players[activePlayerIndex].isBot ? (
              <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-6 space-y-5 shadow-xl">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-mono text-rose-400 font-bold uppercase">
                    {players[activePlayerIndex].name} • Dart {currentRoundDarts.length + 1}/3 einwerfen
                  </p>
                </div>

                {/* Multiplikator-Auswahl (Single, Double, Triple) */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { mult: 1, label: "Single (1x)", color: "border-slate-700 bg-slate-900 text-slate-200" },
                    { mult: 2, label: "Double (2x)", color: "border-amber-500/80 bg-amber-950/30 text-amber-400" },
                    { mult: 3, label: "Triple (3x)", color: "border-rose-500/80 bg-rose-950/30 text-rose-400" },
                  ].map((m) => (
                    <button
                      key={m.mult}
                      onClick={() => setSelectedMultiplier(m.mult as any)}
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

                {/* Segment-Zahlen 1 bis 20 */}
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

                {/* Bullseye & Miss */}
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
          /* --- MATCH ENDSTATISTIK --- */
          <div className="bg-[#120a0e] border border-emerald-950/80 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
            <div className="text-center space-y-2">
              <span className="text-5xl">🏆</span>
              <h2 className="text-3xl font-black text-emerald-400 uppercase tracking-wider">Match beendet!</h2>
              <p className="text-slate-300 text-xs">Der Sieger und alle Match-Statistiken wurden erfolgreich in deinem Account hinterlegt.</p>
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
                onClick={() => router.push("/dashboard")}
                className="flex-1 py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl border border-slate-700 uppercase tracking-wider transition-all"
              >
                Zum Dashboard & Stats
              </button>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
