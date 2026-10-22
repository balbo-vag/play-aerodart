/* ------------------------------------------------------------------ */
/*  NEW GAME PAGE! - AERODART                                         */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Kleine UI-Bausteine (nur Darstellung, keine Spiellogik)            */
/* ------------------------------------------------------------------ */

function SectionLabel({ step, children }: { step?: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      {step !== undefined && (
        <span className="grid h-5 w-5 place-items-center rounded-md border border-cyan-400/40 bg-cyan-400/10 text-[10px] font-black text-cyan-300">
          {step}
        </span>
      )}
      <label className="block text-[11px] font-black uppercase tracking-[0.22em] text-cyan-300">
        {children}
      </label>
      <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/30 to-transparent" />
    </div>
  );
}

function OptionButton({
  active,
  onClick,
  children,
  className = "",
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`relative cursor-pointer overflow-hidden rounded-2xl border font-extrabold transition-all duration-300 ${
        active
          ? "border-cyan-300/80 bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.4)]"
          : "border-white/10 bg-white/[0.03] text-slate-300 backdrop-blur-xl hover:border-cyan-400/30 hover:bg-white/[0.06]"
      } ${className}`}
    >
      {children}
    </motion.button>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <motion.button
      type="button"
      whileHover={{ rotate: 90 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClose}
      className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-slate-400 transition-colors hover:border-rose-400/40 hover:text-white"
    >
      Schließen ✕
    </motion.button>
  );
}

function PrimaryCta({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="group relative mt-2 w-full cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 py-4 text-xs font-black uppercase tracking-[0.18em] text-slate-950 shadow-[0_0_40px_rgba(34,211,238,0.35)] transition-shadow hover:shadow-[0_0_60px_rgba(34,211,238,0.55)]"
    >
      <span className="relative z-10">{children}</span>
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
    </motion.button>
  );
}

interface PlayerPanelProps {
  players: string[];
  playerNameInput: string;
  setPlayerNameInput: (v: string) => void;
  botAvg: number;
  setBotAvg: (v: number) => void;
  onAddPlayer: () => void;
  onAddBot: () => void;
  onRemovePlayer: (index: number) => void;
}

function PlayerPanel({
  players,
  playerNameInput,
  setPlayerNameInput,
  botAvg,
  setBotAvg,
  onAddPlayer,
  onAddBot,
  onRemovePlayer,
}: PlayerPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Spielername eingeben..."
          value={playerNameInput}
          onChange={(e) => setPlayerNameInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onAddPlayer()}
          className="flex-1 rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-xs font-medium text-white placeholder-slate-600 transition-all focus:border-cyan-400/60 focus:shadow-[0_0_25px_rgba(34,211,238,0.15)] focus:outline-none"
        />
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.95 }}
          onClick={onAddPlayer}
          className="cursor-pointer rounded-xl border border-white/10 bg-white/10 px-5 py-3 text-xs font-bold text-white transition-all hover:bg-white/20"
        >
          Hinzufügen
        </motion.button>
      </div>

      <div className="space-y-3.5 rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-xl">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-slate-300">
            Bot Stärke (AVG):{" "}
            <strong className="rounded-md bg-cyan-400/10 px-2 py-0.5 text-cyan-300 tabular-nums">{botAvg}</strong>
          </span>
          <span className="text-[10px] text-slate-500">20 - 120</span>
        </div>

        <input
          type="range"
          min="20"
          max="120"
          step="5"
          value={botAvg}
          onChange={(e) => setBotAvg(Number(e.target.value))}
          className="w-full cursor-pointer accent-cyan-400"
        />

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.97 }}
          onClick={onAddBot}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-950/60 py-3 text-xs font-bold text-cyan-300 transition-all hover:bg-cyan-900/60 hover:shadow-[0_0_25px_rgba(34,211,238,0.2)]"
        >
          🤖 Bot hinzufügen ({botAvg} AVG)
        </motion.button>
      </div>

      <div className="flex min-h-[72px] flex-wrap items-center gap-2 rounded-2xl border border-dashed border-white/10 bg-black/40 p-4">
        {players.length === 0 ? (
          <p className="w-full text-center text-xs text-slate-500">Noch keine Spieler hinzugefügt.</p>
        ) : (
          players.map((player, idx) => (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              key={idx}
              className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.1)]"
            >
              <span>{player.includes("Bot") ? `🤖 ${player}` : `👤 ${player}`}</span>
              <button
                type="button"
                onClick={() => onRemovePlayer(idx)}
                className="ml-1 cursor-pointer text-sm text-slate-400 transition-colors hover:text-rose-400"
              >
                ✕
              </button>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

function ConfigShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0, scale: 0.98 }}
      animate={{ opacity: 1, height: "auto", scale: 1 }}
      exit={{ opacity: 0, height: 0, scale: 0.98 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="overflow-hidden"
    >
      <div className="relative rounded-[1.75rem] bg-gradient-to-br from-cyan-400/50 via-white/[0.06] to-indigo-500/50 p-px shadow-[0_0_60px_rgba(34,211,238,0.15)]">
        <div className="relative space-y-7 overflow-hidden rounded-[1.7rem] bg-[#070b14]/95 p-6 backdrop-blur-2xl sm:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/10 blur-[90px]" />
          <div className="relative flex items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <h2 className="text-xl font-black tracking-tight text-white">{title}</h2>
              <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <div className="relative space-y-7">{children}</div>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Seite                                                              */
/* ------------------------------------------------------------------ */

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

  // CRICKET Konfigurations-States
  const [cricketVariant, setCricketVariant] = useState<"standard" | "cutthroat">("standard");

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
    { id: "cricket", title: "CRICKET", tag: "Taktik", desc: "Besetze die Felder 15 bis 20 und das Bullseye vor deinem Gegner.", active: true },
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

    const matchId = crypto.randomUUID(); // Echte UUID für Supabase-Kompatibilität
    const initialScores: { [key: string]: number } = {};
    const initialWins: { [key: string]: number } = {};

    players.forEach((p) => {
      initialScores[p] = selectedMode === "bob" ? 27 : startScore;
      initialWins[p] = 0;
    });

    const calculatedTargetLegs = legMode === "Individuelle Legs" ? 99 : targetLegs;

    const newMatch = {
      matchId,
      userId: currentUserId,
      mode: selectedMode,
      startScore: selectedMode === "bob" ? 27 : startScore,
      checkoutMode: selectedMode === "x01" ? checkoutMode : null,
      cricketVariant: selectedMode === "cricket" ? cricketVariant : null,
      legMode,
      targetLegs: calculatedTargetLegs,
      isManualEnd: legMode === "Individuelle Legs",
      isAeroFlyEnabled,
      players,
      scores: initialScores,
      legWins: initialWins,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    // 1. LocalStorage als Fallback aktualisieren
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([...history, newMatch]));

    // 2. DIREKT IN SUPABASE SCHREIBEN
    if (currentUserId) {
      try {
        const { error: insertError } = await supabase.from("matches").insert([
          {
            id: matchId,
            user_id: currentUserId,
            match_data: newMatch,
            created_at: newMatch.createdAt,
          },
        ]);

        if (insertError) {
          console.error("Supabase Insert Fehler:", insertError.message);
        } else {
          console.log("Match erfolgreich in Supabase gespeichert!");
        }
      } catch (err) {
        console.error("Unerwarteter Fehler beim Supabase-Speichern:", err);
      }
    }

    if (selectedMode === "bob") {
      router.push(`/dashboard/new-game/bobs27/${matchId}`);
    } else if (selectedMode === "cricket") {
      router.push(`/dashboard/new-game/cricket/${matchId}`);
    } else {
      router.push(`/dashboard/new-game/x01/${matchId}`);
    }
  };
  
  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const playerPanelProps: PlayerPanelProps = {
    players,
    playerNameInput,
    setPlayerNameInput,
    botAvg,
    setBotAvg,
    onAddPlayer: handleAddPlayer,
    onAddBot: handleAddBot,
    onRemovePlayer: handleRemovePlayer,
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-36 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes ng-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes ng-shimmer { to { background-position: 200% center } }
        @keyframes ng-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        .ng-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(340px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.16), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .ng-card.ng-live:hover::before { opacity: 1 }
        .ng-card::after {
          content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none;
          background: radial-gradient(240px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.85), transparent 65%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor; mask-composite: exclude;
          opacity: 0; transition: opacity .3s;
        }
        .ng-card.ng-live:hover::after { opacity: 1 }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      {/* Hintergrund: Grid + Aurora + Vignette */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "ng-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "ng-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[460px] w-[460px] rounded-full bg-fuchsia-600/[0.07] blur-[160px]" style={{ animation: "ng-aurora 30s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.08] bg-[#02030a]/60 px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.35)] backdrop-blur-3xl sm:px-8 sm:py-5">
        <Link href="/dashboard" prefetch={true} className="flex cursor-pointer items-center">
          <div className="relative h-10 w-36">
            <Image
              src="/logo.png"
              alt="AeroDart Logo"
              fill
              className="object-contain object-left drop-shadow-[0_0_14px_rgba(34,211,238,0.35)]"
              priority
            />
          </div>
        </Link>
        <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}>
          <Link
            href="/dashboard"
            prefetch={true}
            className="inline-block rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl transition-all hover:bg-cyan-500/20 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]"
          >
            ← Dashboard
          </Link>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-5xl space-y-9 px-6 py-10">
        {/* Titel */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-3"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300 backdrop-blur-xl">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400" style={{ animation: "ng-ping 1.8s ease-out infinite" }} />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
            </span>
            Neues Spiel
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
            Wähle deinen{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: "linear-gradient(90deg,#67e8f9,#3b82f6,#a78bfa,#67e8f9)",
                backgroundSize: "200% auto",
                animation: "ng-shimmer 6s linear infinite",
              }}
            >
              Spielmodus
            </span>
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-400">
            Klicke auf einen Modus, um ihn im nächsten Schritt anzupassen.
          </p>
        </motion.div>

        {/* X01 KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "x01" && (
            <ConfigShell
              key="x01-config"
              title="X01 Match Konfigurator"
              subtitle="Konfiguriere Legs, Sets und Bot-Stärken für die Datenbank."
              onClose={() => setSelectedMode(null)}
            >
              {/* START SCORE */}
              <div className="space-y-3">
                <SectionLabel step={1}>Start Score</SectionLabel>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[301, 501, 701, 1001].map((score) => (
                    <OptionButton key={score} active={startScore === score} onClick={() => setStartScore(score)} className="py-3.5 text-sm tabular-nums">
                      {score}
                    </OptionButton>
                  ))}
                </div>
              </div>

              {/* CHECKOUT MODUS */}
              <div className="space-y-3">
                <SectionLabel step={2}>Checkout Modus</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {["Straight Out", "Double Out", "Master Out"].map((mode) => (
                    <OptionButton key={mode} active={checkoutMode === mode} onClick={() => setCheckoutMode(mode)} className="py-3.5 text-xs">
                      {mode}
                    </OptionButton>
                  ))}
                </div>
              </div>

              {/* LEGS KONFIGURATION */}
              <div className="space-y-3">
                <SectionLabel step={3}>Leg Modus & Anzahl</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton active={legMode === "First to"} onClick={() => setLegMode("First to")} className="flex items-center justify-between px-4 py-3.5 text-xs">
                    <span>First to...</span>
                    <span className="text-[10px] opacity-80">Fester Modus</span>
                  </OptionButton>
                  <OptionButton active={legMode === "Individuelle Legs"} onClick={() => setLegMode("Individuelle Legs")} className="flex items-center justify-between px-4 py-3.5 text-xs">
                    <span>Individuelle Legs</span>
                    <span className="text-[10px] opacity-80">Popup nach jedem Leg</span>
                  </OptionButton>
                </div>

                <AnimatePresence initial={false}>
                  {legMode === "First to" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <span className="text-xs font-medium text-slate-400">Benötigte Legs zum Sieg:</span>
                        <div className="flex gap-2">
                          {[1, 2, 3, 5, 7].map((num) => (
                            <button
                              type="button"
                              key={num}
                              onClick={() => setTargetLegs(num)}
                              className={`h-10 w-10 cursor-pointer rounded-xl border text-xs font-bold transition-all ${
                                targetLegs === num
                                  ? "border-cyan-400 bg-cyan-400/20 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                                  : "border-white/10 bg-black/30 text-slate-400 hover:border-cyan-400/30 hover:text-white"
                              }`}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={4}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>X01 Match Speichern & Starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* BOB'S 27 KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "bob" && (
            <ConfigShell
              key="bob-config"
              title="Bob's 27 Konfigurator"
              subtitle="Trainiere deine Doppel von Doppel 1 bis Doppel 20 inklusive Bullseye."
              onClose={() => setSelectedMode(null)}
            >
              {/* INFO BOX */}
              <div className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.08] p-5 text-xs leading-relaxed text-slate-300">
                <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-cyan-300 to-blue-500" />
                <strong className="mb-1 block text-cyan-300">Regeln:</strong>
                Du startest mit 27 Punkten. Reihum wirfst du 3 Darts auf die jeweiligen Doppel (D1 bis D20, zum Schluss Bull). Triffst du kein Doppel, wird der doppelte Wert des Ziels von deiner Punktzahl abgezogen.
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Bob's 27 Training starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* CRICKET KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "cricket" && (
            <ConfigShell
              key="cricket-config"
              title="Cricket Konfigurator"
              subtitle="Wähle deine bevorzugte Cricket-Regelvariante."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Cricket Variante</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={cricketVariant === "standard"}
                    onClick={() => setCricketVariant("standard")}
                    className="p-4 text-left"
                  >
                    <div className="font-bold text-sm">Standard Cricket</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-1">
                      Punkte sammeln auf offene Zahlen, solange der Gegner sie nicht geschlossen hat.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={cricketVariant === "cutthroat"}
                    onClick={() => setCricketVariant("cutthroat")}
                    className="p-4 text-left"
                  >
                    <div className="font-bold text-sm">Cut-Throat Cricket</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-1">
                      Strafpunkte fliegen zum Gegner, wer am Ende die wenigsten Punkte hat, gewinnt.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={2}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Cricket Match Starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* MODUS LISTE */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {gameModes.map((mode, i) => {
            const isSelected = selectedMode === mode.id;
            return (
              <motion.div
                key={mode.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                whileHover={mode.active ? { y: -4, scale: 1.01 } : {}}
                whileTap={mode.active ? { scale: 0.98 } : {}}
                onMouseMove={handleCardMove}
                onClick={() => {
                  if (mode.active) {
                    if (mode.id === "x01") {
                      setSelectedMode(selectedMode === "x01" ? null : "x01");
                    } else if (mode.id === "bob") {
                      setSelectedMode(selectedMode === "bob" ? null : "bob");
                    } else if (mode.id === "cricket") {
                      setSelectedMode(selectedMode === "cricket" ? null : "cricket");
                    }
                  }
                }}
                className={`ng-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-7 shadow-xl backdrop-blur-2xl transition-colors duration-300 ${
                  mode.active
                    ? `ng-live cursor-pointer ${
                        isSelected
                          ? "border-cyan-400/60 bg-cyan-400/[0.07] shadow-[0_0_45px_rgba(34,211,238,0.2)]"
                          : "border-white/[0.08] bg-white/[0.035] hover:border-cyan-400/30"
                      }`
                    : "cursor-not-allowed border-white/[0.06] bg-white/[0.02] opacity-55"
                }`}
              >
                {/* Große Hintergrundnummer */}
                <span className="pointer-events-none absolute -right-2 -top-4 select-none text-7xl font-black text-white/[0.03] transition-colors group-hover:text-cyan-300/[0.07]">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div className="relative space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-base font-bold tracking-tight text-white transition-colors group-hover:text-cyan-300">
                      {mode.title}
                    </h3>
                    <span className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                      {mode.tag}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-400">{mode.desc}</p>
                </div>

                <div className="relative mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs font-medium">
                  <span className="flex items-center gap-2 text-slate-500">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        mode.active ? "bg-emerald-400 shadow-[0_0_10px_#34d399]" : "bg-slate-600"
                      }`}
                    />
                    {mode.active ? "Verfügbar" : "Demnächst"}
                  </span>
                  <span
                    className={
                      mode.active
                        ? "font-semibold text-cyan-400 transition-transform duration-300 group-hover:translate-x-1.5"
                        : "text-slate-600"
                    }
                  >
                    {mode.active ? "Konfigurieren →" : "Gesperrt"}
                  </span>
                </div>
              </motion.div>
            );
          })}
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