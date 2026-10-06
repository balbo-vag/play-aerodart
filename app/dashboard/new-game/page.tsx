"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

export default function NewGamePage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // User Auth States
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string>("");

  // Modus-Konfigurations-States
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  
  // X01 Konfigurations-States
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<string>("Double Out");
  const [legMode, setLegMode] = useState<"First to" | "Individuelle Legs">("First to");
  const [targetLegs, setTargetLegs] = useState<number>(3);
  const [isManualEnd, setIsManualEnd] = useState<boolean>(false);
  
  // BOB'S 27 Konfigurations-States
  const [bobStartDouble, setBobStartDouble] = useState<number>(1);

  // AeroFLY State (Autoscoring)
  const [isAeroFlyEnabled, setIsAeroFlyEnabled] = useState<boolean>(false);

  // Spieler & Bots Management States
  const [players, setPlayers] = useState<string[]>([]);
  const [playerNameInput, setPlayerNameInput] = useState<string>("");
  const [botAvg, setBotAvg] = useState<number>(60);

  // 1. Eingeloggten User automatisch aus Supabase laden
  useEffect(() => {
    async function loadCurrentUser() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        const uid = session.user.id;
        setCurrentUserId(uid);

        const { data: profile } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", uid)
          .maybeSingle();

        const username =
          profile?.username ||
          session.user.user_metadata?.username ||
          session.user.email?.split("@")[0] ||
          "Spieler 1";

        setCurrentUsername(username);
        setPlayers((prev) => (prev.length === 0 ? [username] : prev));
      }
    }

    loadCurrentUser();
  }, []);

  const gameModes = [
    { id: "x01", title: "X01 MATCH", tag: "Klassisch", desc: "Der Standard. Herunterzählen von Startpunkten bis auf Punkt Null mit Checkout.", active: true },
    { id: "bob", title: "BOB'S 27", tag: "Training", desc: "Starte mit 27 Punkten. Treffe die geforderten Doppel um Punkte zu sammeln.", active: true },
    { id: "cricket", title: "CRICKET", tag: "Taktik", desc: "Besetze die Felder 15 bis 20 und das Bullseye vor deinem Gegner.", active: false },
    { id: "atc", title: "AROUND THE CLOCK", tag: "Präzision", desc: "Treffe nacheinander alle Segmente von 1 bis 20 und schließe mit Bull ab.", active: false },
    { id: "halve", title: "HALVE IT / SHANGHAI", tag: "Party", desc: "Sammle Punkte auf vorgegebene Ziele. Bei Fehlschuss halbiert sich dein Score.", active: false },
    { id: "high", title: "HIGH SCORE", tag: "Power", desc: "Wer erzielt in 7 Runden (21 Darts) die höchste Punktzahl?", active: false },
    { id: "elim", title: "ELIMINATION", tag: "Party", desc: "Erreiche die genaue Punktzahl des Gegners, um ihn wieder auf 0 zu werfen.", active: false },
    { id: "170", title: "170 / CHECKOUT TRAINER", tag: "Pro Training", desc: "Trainiere spezifische High-Finish-Wege ab 170 unter Zeitdruck.", active: false },
  ];

  const handleAddPlayer = () => {
    if (playerNameInput.trim() !== "") {
      setPlayers((prev) => [...prev, playerNameInput.trim()]);
      setPlayerNameInput("");
    }
  };

  const handleAddBot = () => {
    const botName = `Bot ${botAvg}`;
    setPlayers((prev) => [...prev, botName]);
  };

  const handleRemovePlayer = (index: number) => {
    setPlayers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleStartMatch = async () => {
    if (players.length === 0) {
      alert("Bitte füge mindestens einen Spieler oder Bot hinzu!");
      return;
    }

    const matchId = `match_${Date.now()}`;
    const initialScores: { [key: string]: number } = {};
    const initialWins: { [key: string]: number } = {};

    players.forEach((p) => {
      initialScores[p] = selectedMode === "bob" ? 27 : startScore;
      initialWins[p] = 0;
    });

    const newMatch = {
      matchId,
      userId: currentUserId,
      mode: selectedMode,
      startScore: selectedMode === "bob" ? 27 : startScore,
      checkoutMode: selectedMode === "x01" ? checkoutMode : null,
      legMode,
      // Korrektur: Wenn "First to" gewählt ist, nehmen wir explizit targetLegs, ansonsten Standard oder null
      targetLegs: legMode === "Individuelle Legs" ? 99 : targetLegs,
      isManualEnd: legMode === "Individuelle Legs",
      isAeroFlyEnabled,
      players,
      scores: initialScores,
      legWins: initialWins,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([...history, newMatch]));

    if (currentUserId) {
      try {
        await supabase.from("matches").insert([
          {
            match_id: matchId,
            user_id: currentUserId,
            players: players,
            status: "active",
            is_aerofly_enabled: isAeroFlyEnabled,
            created_at: newMatch.createdAt,
          },
        ]);
      } catch (err) {
        console.error("Fehler beim Speichern in Supabase:", err);
      }
    }

    if (selectedMode === "bob") {
      router.push(`/dashboard/new-game/bobs27/${matchId}`);
    } else {
      router.push(`/dashboard/new-game/x01/${matchId}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      
      {/* 🌊 Liquid Glass Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* 🌟 Liquid Glass Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <Link href="/dashboard" prefetch={true} className="flex items-center cursor-pointer">
          <div className="relative w-36 h-10">
            <Image 
              src="/logo.png" 
              alt="AeroDart Logo" 
              fill 
              className="object-contain object-left" 
              priority 
            />
          </div>
        </Link>
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}>
          <Link 
            href="/dashboard"
            prefetch={true} 
            className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl inline-block"
          >
            ← Dashboard
          </Link>
        </motion.div>
      </header>

      {/* 🚀 Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8 relative z-10">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Wähle deinen Spielmodus</h1>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">Klicke auf einen Modus, um ihn im nächsten Schritt anzupassen.</p>
        </div>

        {/* X01 KONFIGURATOR MODAL */}
        <AnimatePresence>
          {selectedMode === "x01" && (
            <motion.div 
              initial={{ opacity: 0, height: 0, scale: 0.98 }}
              animate={{ opacity: 1, height: "auto", scale: 1 }}
              exit={{ opacity: 0, height: 0, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="bg-[#090d16]/90 backdrop-blur-2xl border border-cyan-500/30 rounded-3xl p-7 space-y-6 shadow-[0_0_40px_rgba(34,211,238,0.12)]">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <div>
                    <h2 className="text-xl font-black text-white tracking-tight">X01 Match Konfigurator</h2>
                    <p className="text-xs text-slate-400">Konfiguriere Legs, Sets und Bot-Stärken für die Datenbank.</p>
                  </div>
                  <motion.button 
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSelectedMode(null)}
                    className="text-xs text-slate-400 hover:text-white bg-white/5 px-3.5 py-1.5 rounded-xl border border-white/10 transition-all"
                  >
                    Schließen ✕
                  </motion.button>
                </div>

                {/* START SCORE */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-cyan-400 uppercase tracking-widest block">Start Score</label>
                  <div className="grid grid-cols-4 gap-3">
                    {[301, 501, 701, 1001].map((score) => (
                      <motion.button
                        key={score}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setStartScore(score)}
                        className={`py-3 rounded-2xl border text-sm font-extrabold transition-all cursor-pointer ${
                          startScore === score
                            ? "bg-cyan-500 border-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                            : "bg-black/40 border-white/10 text-slate-300 hover:border-white/20"
                        }`}
                      >
                        {score}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* CHECKOUT MODUS */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-cyan-400 uppercase tracking-widest block">Checkout Modus</label>
                  <div className="grid grid-cols-3 gap-3">
                    {["Straight Out", "Double Out", "Master Out"].map((mode) => (
                      <motion.button
                        key={mode}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setCheckoutMode(mode)}
                        className={`py-3 rounded-2xl border text-xs font-extrabold transition-all cursor-pointer ${
                          checkoutMode === mode
                            ? "bg-cyan-500 border-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                            : "bg-black/40 border-white/10 text-slate-300 hover:border-white/20"
                        }`}
                      >
                        {mode}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* LEGS KONFIGURATION */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-cyan-400 uppercase tracking-widest block">Leg Modus & Anzahl</label>
                  <div className="grid grid-cols-2 gap-3">
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setLegMode("First to")}
                      className={`py-3 px-4 rounded-2xl border text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between ${
                        legMode === "First to"
                          ? "bg-cyan-500 border-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                          : "bg-black/40 border-white/10 text-slate-300 hover:border-white/20"
                      }`}
                    >
                      <span>First to...</span>
                      <span className="text-[10px] opacity-80">Fester Modus</span>
                    </motion.button>

                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setLegMode("Individuelle Legs")}
                      className={`py-3 px-4 rounded-2xl border text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between ${
                        legMode === "Individuelle Legs"
                          ? "bg-cyan-500 border-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                          : "bg-black/40 border-white/10 text-slate-300 hover:border-white/20"
                      }`}
                    >
                      <span>Individuelle Legs</span>
                      <span className="text-[10px] opacity-80">Popup nach jedem Leg</span>
                    </motion.button>
                  </div>

                  {legMode === "First to" && (
                    <div className="pt-2 flex gap-2 items-center">
                      <span className="text-xs text-slate-400 font-medium">Benötigte Legs zum Sieg:</span>
                      <div className="flex gap-2">
                        {[1, 2, 3, 5, 7].map((num) => (
                          <button
                            key={num}
                            onClick={() => setTargetLegs(num)}
                            className={`w-9 h-9 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                              targetLegs === num
                                ? "bg-cyan-400/20 border-cyan-400 text-cyan-300"
                                : "bg-black/30 border-white/10 text-slate-400 hover:text-white"
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* SPIELER & BOTS SECTION */}
                <div className="space-y-4 pt-2">
                  <label className="text-xs font-black text-cyan-400 uppercase tracking-widest block">
                    Spieler & Bots hinzufügen
                  </label>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Spielername eingeben..."
                      value={playerNameInput}
                      onChange={(e) => setPlayerNameInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddPlayer()}
                      className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
                    />
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={handleAddPlayer}
                      className="bg-white/10 hover:bg-white/20 text-white border border-white/10 px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer"
                    >
                      Hinzufügen
                    </motion.button>
                  </div>

                  <div className="bg-black/30 border border-white/10 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-300">Bot Stärke (AVG): <strong className="text-cyan-300">{botAvg}</strong></span>
                      <span className="text-slate-500 text-[10px]">20 - 120</span>
                    </div>

                    <input
                      type="range"
                      min="20"
                      max="120"
                      step="5"
                      value={botAvg}
                      onChange={(e) => setBotAvg(Number(e.target.value))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleAddBot}
                      className="w-full py-2.5 bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-300 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      🤖 Bot hinzufügen ({botAvg} AVG)
                    </motion.button>
                  </div>

                  <div className="bg-black/40 border border-white/10 rounded-2xl p-4 min-h-[70px] flex flex-wrap gap-2 items-center">
                    {players.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center w-full">Noch keine Spieler hinzugefügt.</p>
                    ) : (
                      players.map((player, idx) => (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          key={idx}
                          className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-2"
                        >
                          <span>{player.includes("Bot") ? `🤖 ${player}` : `👤 ${player}`}</span>
                          <button
                            onClick={() => handleRemovePlayer(idx)}
                            className="text-slate-400 hover:text-rose-400 text-sm ml-1 transition-colors cursor-pointer"
                          >
                            ✕
                          </button>
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>

                {/* MATCH STARTEN BUTTON */}
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleStartMatch}
                  className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-2xl uppercase tracking-wider transition-all text-xs shadow-lg hover:shadow-cyan-500/20 cursor-pointer mt-4"
                >
                  X01 Match Speichern & Starten 🎯
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* BOB'S 27 KONFIGURATOR MODAL */}
        <AnimatePresence>
          {selectedMode === "bob" && (
            <motion.div 
              initial={{ opacity: 0, height: 0, scale: 0.98 }}
              animate={{ opacity: 1, height: "auto", scale: 1 }}
              exit={{ opacity: 0, height: 0, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="bg-[#090d16]/90 backdrop-blur-2xl border border-cyan-500/30 rounded-3xl p-7 space-y-6 shadow-[0_0_40px_rgba(34,211,238,0.12)]">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <div>
                    <h2 className="text-xl font-black text-white tracking-tight">Bob's 27 Konfigurator</h2>
                    <p className="text-xs text-slate-400">Trainiere deine Doppel von Doppel 1 bis Doppel 20 inklusive Bullseye.</p>
                  </div>
                  <motion.button 
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSelectedMode(null)}
                    className="text-xs text-slate-400 hover:text-white bg-white/5 px-3.5 py-1.5 rounded-xl border border-white/10 transition-all"
                  >
                    Schließen ✕
                  </motion.button>
                </div>

                {/* INFO BOX */}
                <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-2xl p-4 text-xs text-slate-300 leading-relaxed">
                  <strong className="text-cyan-300 block mb-1">Regeln:</strong>
                  Du startest mit 27 Punkten. Reihum wirfst du 3 Darts auf die jeweiligen Doppel (D1 bis D20, zum Schluss Bull). Triffst du kein Doppel, wird der doppelte Wert des Ziels von deiner Punktzahl abgezogen.
                </div>

                {/* SPIELER & BOTS SECTION */}
                <div className="space-y-4">
                  <label className="text-xs font-black text-cyan-400 uppercase tracking-widest block">
                    Spieler & Bots hinzufügen
                  </label>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Spielername eingeben..."
                      value={playerNameInput}
                      onChange={(e) => setPlayerNameInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddPlayer()}
                      className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
                    />
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={handleAddPlayer}
                      className="bg-white/10 hover:bg-white/20 text-white border border-white/10 px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer"
                    >
                      Hinzufügen
                    </motion.button>
                  </div>

                  <div className="bg-black/30 border border-white/10 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-300">Bot Stärke (AVG): <strong className="text-cyan-300">{botAvg}</strong></span>
                      <span className="text-slate-500 text-[10px]">20 - 120</span>
                    </div>

                    <input
                      type="range"
                      min="20"
                      max="120"
                      step="5"
                      value={botAvg}
                      onChange={(e) => setBotAvg(Number(e.target.value))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleAddBot}
                      className="w-full py-2.5 bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-300 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      🤖 Bot hinzufügen ({botAvg} AVG)
                    </motion.button>
                  </div>

                  <div className="bg-black/40 border border-white/10 rounded-2xl p-4 min-h-[70px] flex flex-wrap gap-2 items-center">
                    {players.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center w-full">Noch keine Spieler hinzugefügt.</p>
                    ) : (
                      players.map((player, idx) => (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          key={idx}
                          className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-2"
                        >
                          <span>{player.includes("Bot") ? `🤖 ${player}` : `👤 ${player}`}</span>
                          <button
                            onClick={() => handleRemovePlayer(idx)}
                            className="text-slate-400 hover:text-rose-400 text-sm ml-1 transition-colors cursor-pointer"
                          >
                            ✕
                          </button>
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>

                {/* MATCH STARTEN BUTTON */}
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleStartMatch}
                  className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-2xl uppercase tracking-wider transition-all text-xs shadow-lg hover:shadow-cyan-500/20 cursor-pointer mt-4"
                >
                  Bob's 27 Training starten 🎯
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODUS LISTE */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {gameModes.map((mode) => (
            <motion.div
              key={mode.id}
              whileHover={mode.active ? { y: -3, scale: 1.01 } : {}}
              whileTap={mode.active ? { scale: 0.98 } : {}}
              onClick={() => {
                if (mode.active) {
                  if (mode.id === "x01") {
                    setSelectedMode(selectedMode === "x01" ? null : "x01");
                  } else if (mode.id === "bob") {
                    setSelectedMode(selectedMode === "bob" ? null : "bob");
                  }
                }
              }}
              className={`bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-7 transition-all shadow-xl flex flex-col justify-between ${
                mode.active
                  ? "hover:border-cyan-400/40 hover:shadow-[0_8px_32px_0_rgba(34,211,238,0.15)] cursor-pointer group hover:bg-white/[0.05]"
                  : "opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors tracking-tight">
                    {mode.title}
                  </h3>
                  <span className="text-[10px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 px-3 py-1 rounded-xl uppercase tracking-wider">
                    {mode.tag}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{mode.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs font-medium">
                <span className="text-slate-500">{mode.active ? "Verfügbar" : "Demnächst"}</span>
                <span className={mode.active ? "text-cyan-400 font-semibold group-hover:translate-x-1.5 transition-transform duration-300" : "text-slate-600"}>
                  {mode.active ? "Konfigurieren →" : "Gesperrt"}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </main>

      {/* Profil Modal */}
      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}