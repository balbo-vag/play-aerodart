"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

interface Player {
  id: string;
  name: string;
  isBot: boolean;
  botLevel?: number; // 30 bis 110 (Avg)
  score: number;
}

export default function X01GamePage() {
  const router = useRouter();

  // --- SETUP STATE ---
  const [startScoreOption, setStartScoreOption] = useState<string>("501");
  const [customScoreInput, setCustomScoreInput] = useState<string>("501");
  const [outMode, setOutMode] = useState<"double" | "single" | "master">("double");
  const [players, setPlayers] = useState<Player[]>([
    { id: "1", name: "Du", isBot: false, score: 501 },
    { id: "2", name: "Bot Pro", isBot: true, botLevel: 60, score: 501 },
  ]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newBotLevel, setNewBotLevel] = useState<number>(50);

  // --- LIVE SPIEL STATE ---
  const [step, setStep] = useState<"setup" | "playing">("setup");
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  
  // Wurf-Eingabe für Lokale Spieler (bis zu 3 Darts pro Aufnahme)
  const [currentDartInput, setCurrentDartInput] = useState<string>("");
  const [currentRoundDarts, setCurrentRoundDarts] = useState<number[]>([]);
  
  // Bot Live-Anzeige
  const [botLiveThrowText, setBotLiveThrowText] = useState<string>("");
  const [matchHistory, setMatchHistory] = useState<string[]>([]);
  const [winner, setWinner] = useState<string | null>(null);

  // Lokalen Spieler hinzufügen
  const addLocalPlayer = () => {
    if (!newPlayerName.trim()) return;
    const finalScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
    setPlayers([...players, { id: Date.now().toString(), name: newPlayerName.trim(), isBot: false, score: finalScore }]);
    setNewPlayerName("");
  };

  const addBotPlayer = () => {
    const finalScore = startScoreOption === "custom" ? parseInt(customScoreInput) || 501 : parseInt(startScoreOption);
    setPlayers([...players, { id: Date.now().toString(), name: `Bot (${newBotLevel} Avg)`, isBot: true, botLevel: newBotLevel, score: finalScore }]);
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

    const initializedPlayers = players.map(p => ({ ...p, score: finalScore }));
    setPlayers(initializedPlayers);
    setActivePlayerIndex(0);
    setCurrentRoundDarts([]);
    setStep("playing");
    setMatchHistory([`🎯 X01 Match gestartet mit ${finalScore} Punkten (${outMode.toUpperCase()} OUT)`]);
  };

  // Hilfsfunktion: Prüft, ob ein einzelner Dart-Treffer ein gültiges Checkout-Ende ist
  const isValidCheckout = (remainingAfterThrow: number, dartValue: number, isDoubleSegment: boolean, isBullseye: boolean): boolean => {
    if (remainingAfterThrow !== 0) return false;

    if (outMode === "single") {
      return true; // Jedes Feld beendet das Spiel
    }
    if (outMode === "double") {
      return isDoubleSegment || (isBullseye && dartValue === 50); // Nur Doppel oder Double-Bull (50)
    }
    if (outMode === "master") {
      return isDoubleSegment || isBullseye || dartValue > 20; // Doppel, Triple oder Bull
    }
    return false;
  };

  // Lokaler Spieler wirft einen einzelnen Dart
  const handleLocalDartThrow = (points: number, isDouble: boolean = false, isBull: boolean = false) => {
    if (winner !== null) return;
    const currentPlayer = players[activePlayerIndex];

    if (points < 0 || points > 60) {
      alert("Ungültiger Dart-Wert.");
      return;
    }

    const newRound = [...currentRoundDarts, points];
    setCurrentRoundDarts(newRound);

    const currentScore = currentPlayer.score;
    const tempScore = currentScore - points;

    // Überworfen Check
    if (tempScore < 0 || tempScore === 1 || (tempScore === 0 && !isValidCheckout(tempScore, points, isDouble, isBull))) {
      setMatchHistory(prev => [`❌ ${currentPlayer.name} hat sich überworfen! (Rest bleibt ${currentScore})`, ...prev]);
      // Runde sofort beenden bei Bust
      finishPlayerTurn(currentScore, [...newRound]);
      return;
    }

    // Wenn Score auf 0 und gültiges Checkout
    if (tempScore === 0) {
      updatePlayerScoreAndFinish(tempScore, [...newRound]);
      return;
    }

    // Wenn 3 Darts geworfen wurden
    if (newRound.length === 3) {
      finishPlayerTurn(tempScore, newRound);
    } else {
      currentPlayer.score = tempScore; // Zwischenstand aktualisieren
      setPlayers([...players]);
    }
  };

  // Schnelleingabe für Gesamtaufnahme (z.B. Button "140")
  const handleLocalTotalThrow = (totalScore: number) => {
    if (totalScore < 0 || totalScore > 180) return;
    const currentPlayer = players[activePlayerIndex];
    const currentScore = currentPlayer.score;
    const tempScore = currentScore - totalScore;

    if (tempScore < 0 || tempScore === 1) {
      setMatchHistory(prev => [`❌ ${currentPlayer.name} hat sich überworfen (${totalScore})!`, ...prev]);
      finishPlayerTurn(currentScore, [totalScore]);
      return;
    }

    updatePlayerScoreAndFinish(tempScore, [totalScore]);
  };

  const updatePlayerScoreAndFinish = (newScore: number, dartsThrown: number[]) => {
    const currentPlayer = players[activePlayerIndex];
    currentPlayer.score = newScore;
    const totalRoundScore = dartsThrown.reduce((a, b) => a + b, 0);

    setMatchHistory(prev => [
      `🎯 ${currentPlayer.name} wirft ${totalRoundScore} Pkt. (Darts: ${dartsThrown.join(", ")}). Rest: ${newScore}`,
      ...prev
    ]);

    if (newScore === 0) {
      setWinner(currentPlayer.name);
      setMatchHistory(prev => [`🏆 ${currentPlayer.name} hat das Spiel gewonnen!`, ...prev]);
      setPlayers([...players]);
      return;
    }

    setPlayers([...players]);
    moveToNextPlayer();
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
    if (nextPlayer.isBot && winner === null) {
      // Bot-Zug in Echtzeit starten
      executeBotLiveTurn(nextPlayer, nextIndex);
    }
  };

  // --- BOT ECHTZEIT-LOGIK (WIRFT JEDEN DART EINZELN) ---
  const executeBotLiveTurn = (bot: Player, botIndex: number) => {
    if (winner !== null) return;

    let avg = bot.botLevel || 50;
    let singleDartAvg = avg / 3; // Ungefährer Schnitt pro Dart

    let dartsToThrowCount = 3;
    let currentBotScore = bot.score;
    let botRoundDarts: number[] = [];

    let dartStep = 0;

    const throwNextBotDart = () => {
      if (winner !== null) return;
      if (dartStep >= dartsToThrowCount || currentBotScore === 0) {
        // Bot Runde beendet
        setBotLiveThrowText("");
        let updatedPlayers = [...players];
        updatedPlayers[botIndex].score = currentBotScore;
        setPlayers(updatedPlayers);

        const totalThrown = botRoundDarts.reduce((a, b) => a + b, 0);
        setMatchHistory(prev => [`🤖 ${bot.name} wirft insgesamt ${totalThrown} Pkt. Rest: ${currentScoreText(currentBotScore)}`, ...prev]);

        if (currentBotScore === 0) {
          setWinner(bot.name);
          setMatchHistory(prev => [`🏆 ${bot.name} hat das Spiel gewonnen!`, ...prev]);
          return;
        }

        // Weiter zum nächsten Spieler
        let nextIndex = (botIndex + 1) % players.length;
        setActivePlayerIndex(nextIndex);
        if (players[nextIndex].isBot && winner === null) {
          setTimeout(() => executeBotLiveTurn(players[nextIndex], nextIndex), 1000);
        }
        return;
      }

      // Einen einzelnen Dart berechnen
      let randomVal = Math.round(singleDartAvg + (Math.random() * 16 - 8));
      if (randomVal < 0) randomVal = 0;
      if (randomVal > 60) randomVal = 60; // Max Tripple 20

      // Checkout Finish Logik für den letzten Dart
      let tempScore = currentBotScore - randomVal;
      if (tempScore < 0 || tempScore === 1) {
        // Überworfen
        setBotLiveThrowText(`❌ ${bot.name} wirft ${randomVal} (Überworfen!)`);
        setMatchHistory(prev => [`❌ ${bot.name} hat sich überworfen mit Dart ${randomVal}`, ...prev]);
        setTimeout(() => {
          setBotLiveThrowText("");
          // Bot-Runde bricht bei Überwurf ab
          let updatedPlayers = [...players];
          setPlayers(updatedPlayers);
          let nextIndex = (botIndex + 1) % players.length;
          setActivePlayerIndex(nextIndex);
          if (players[nextIndex].isBot && winner === null) {
            setTimeout(() => executeBotLiveTurn(players[nextIndex], nextIndex), 1000);
          }
        }, 1200);
        return;
      }

      currentBotScore = tempScore;
      botRoundDarts.push(randomVal);
      setBotLiveThrowText(`🎯 ${bot.name} wirft Dart ${dartStep + 1}: ${randomVal} (Rest: ${currentBotScore})`);

      // Spieler-Score temporär live aktualisieren für die Anzeige
      players[botIndex].score = currentBotScore;
      setPlayers([...players]);

      dartStep++;
      setTimeout(throwNextBotDart, 900); // 900ms Pause zwischen den Darts
    };

    setTimeout(throwNextBotDart, 600);
  };

  const currentScoreText = (score: number) => score;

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
          /* ================= SETUP ANSICHT ================= */
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-wider">X01 – Spielkonfiguration</h1>
              <p className="text-xs text-slate-400 mt-1">Wähle Startpunkte, Checkout-Regeln und füge lokale Spieler oder Bots hinzu.</p>
            </div>

            {/* Startpunkte */}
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

            {/* Checkout Out-Modus */}
            <div className="space-y-2">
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

            {/* Teilnehmer Verwaltung */}
            <div className="space-y-3 pt-2 border-t border-rose-950/60">
              <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Teilnehmer ({players.length})</label>
              
              <div className="space-y-2">
                {players.map((p) => (
                  <div key={p.id} className="flex items-center justify-between bg-slate-900/80 border border-slate-800 px-4 py-3 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="text-base">{p.isBot ? "🤖" : "🎯"}</span>
                      <div>
                        <p className="font-extrabold text-white text-xs uppercase">{p.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{p.isBot ? `Bot Avg: ${p.botLevel}` : "Lokaler Spieler"}</p>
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

              {/* Hinzufügen Steuerung */}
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
        ) : (
          /* ================= LIVE SPIEL ANSICHT ================= */
          <div className="space-y-6">
            {/* Gewinner Banner */}
            {winner && (
              <div className="bg-emerald-950/80 border border-emerald-500 rounded-2xl p-6 text-center space-y-3 shadow-2xl animate-bounce">
                <h2 className="text-2xl font-black text-emerald-400 uppercase">🎉 GEWINNER! 🎉</h2>
                <p className="text-white font-bold text-lg">{winner} hat das Match gewonnen!</p>
                <div className="flex justify-center gap-4 pt-2">
                  <button
                    onClick={() => setStep("setup")}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow"
                  >
                    Neues Match konfigurieren
                  </button>
                  <button
                    onClick={() => router.push("/dashboard")}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-xl border border-slate-700"
                  >
                    Zurück zum Dashboard
                  </button>
                </div>
              </div>
            )}

            {/* Scoreboard aller Spieler */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {players.map((p, idx) => (
                <div
                  key={p.id}
                  className={`p-4 rounded-2xl border text-center transition-all ${
                    idx === activePlayerIndex && winner === null
                      ? "bg-rose-950/40 border-rose-500 shadow-xl scale-[1.02]"
                      : "bg-[#120a0e] border-rose-950/60 opacity-80"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase text-slate-400 truncate flex items-center justify-center gap-1">
                    <span>{p.isBot ? "🤖" : "🎯"}</span> {p.name}
                  </p>
                  <p className="text-3xl font-mono font-black text-white mt-1">{p.score}</p>
                  {idx === activePlayerIndex && winner === null && (
                    <span className="inline-block mt-1 text-[9px] font-mono font-bold bg-rose-500 text-white px-2 py-0.5 rounded-full animate-pulse">
                      Am Zug
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Eingabe für Lokalen Spieler */}
            {!winner && !players[activePlayerIndex].isBot ? (
              <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-6 space-y-4 shadow-xl text-center">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-mono text-rose-400 font-bold uppercase">
                    {players[activePlayerIndex].name} ist am Zug (Dart {currentRoundDarts.length + 1} von 3)
                  </p>
                  {currentRoundDarts.length > 0 && (
                    <p className="text-xs font-mono text-slate-300">
                      Bisher geworfen: <strong className="text-white">{currentRoundDarts.join(" + ")}</strong>
                    </p>
                  )}
                </div>

                {/* Schnell-Auswahl Gesamtaufnahme */}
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
                    placeholder="Einzelner Dart Wert (0-60)"
                    id="singleDartInput"
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-rose-500"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const val = parseInt((e.target as HTMLInputElement).value);
                        if (!isNaN(val) && val >= 0 && val <= 60) {
                          handleLocalDartThrow(val, false, false);
                          (e.target as HTMLInputElement).value = "";
                        } else {
                          alert("Bitte Wert zwischen 0 und 60 eingeben.");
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
                      } else {
                        alert("Bitte gültigen Dart-Wert (0-60) eingeben.");
                      }
                    }}
                    className="px-6 py-3 bg-rose-600 hover:bg-rose-500 rounded-xl font-bold text-white text-xs transition-all shadow"
                  >
                    Einzelner Dart
                  </button>
                </div>
              </div>
            ) : !winner ? (
              /* Bot Echtzeit-Live Anzeige */
              <div className="bg-[#120a0e] border border-emerald-950/80 rounded-2xl p-6 text-center shadow-xl space-y-3">
                <p className="text-xs font-mono text-emerald-400 font-bold animate-pulse">
                  🤖 Bot am Zug...
                </p>
                <div className="text-lg font-mono font-bold text-white bg-slate-900 border border-slate-800 py-3 rounded-xl">
                  {botLiveThrowText || "Berechne Wurf..."}
                </div>
              </div>
            ) : null}

            {/* Verlauf */}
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
        )}
      </main>

      <BottomNav />
    </div>
  );
}
