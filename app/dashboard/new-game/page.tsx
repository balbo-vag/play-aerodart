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
import {
  DEFAULT_ATC,
  DEFAULT_BULLGROUP,
  DEFAULT_COUNTUP,
  DEFAULT_HIGH,
  DEFAULT_KILLER,
  DEFAULT_PRESSURE,
  DEFAULT_SHANGHAI,
  DEFAULT_TTT,
  MODE_ROUTE,
  isNewMode,
  makeHalveTargets,
} from "@/lib/gameModes";
import type {
  AtcConfig,
  BullGroupConfig,
  CountUpConfig,
  HalveConfig,
  HighScoreConfig,
  KillerConfig,
  PressureConfig,
  ShanghaiConfig,
  TicTacToeConfig,
} from "@/lib/gameModes";

/* ------------------------------------------------------------------ */
/*  Kleine UI-Bausteine (nur Darstellung, keine Spiellogik)            */
/* ------------------------------------------------------------------ */

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

function SectionLabel({ step, children }: { step?: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {step !== undefined && (
        <span className="grid h-6 w-6 place-items-center rounded-full bg-white/[0.08] text-xs font-bold tabular-nums text-slate-200 ring-1 ring-white/10">
          {step}
        </span>
      )}
      <label className="block text-sm font-semibold text-slate-200">{children}</label>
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
      aria-pressed={active}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`relative cursor-pointer rounded-2xl border font-semibold transition-colors duration-200 ${FOCUS_RING} ${
        active
          ? "border-cyan-300/70 bg-cyan-400/[0.14] text-white shadow-[inset_0_0_0_1px_rgba(103,232,249,0.25)]"
          : "border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-white/20 hover:bg-white/[0.05] hover:text-white"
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
      whileTap={{ scale: 0.94 }}
      onClick={onClose}
      className={`cursor-pointer rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white ${FOCUS_RING}`}
    >
      Schließen ✕
    </motion.button>
  );
}

function PrimaryCta({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`mt-2 w-full cursor-pointer rounded-2xl bg-white py-4 text-base font-semibold text-slate-950 shadow-[0_16px_40px_-14px_rgba(255,255,255,0.55)] transition-colors hover:bg-cyan-300 ${FOCUS_RING}`}
    >
      {children}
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
          className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-medium text-white placeholder-slate-500 transition-colors focus:border-cyan-300/60 focus:bg-white/[0.05] focus:outline-none focus:ring-2 focus:ring-cyan-300/20"
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onAddPlayer}
          className={`cursor-pointer rounded-2xl bg-white/[0.08] px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/10 transition-colors hover:bg-white/[0.14] ${FOCUS_RING}`}
        >
          Hinzufügen
        </motion.button>
      </div>

      <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-300">
            Bot Stärke (AVG):{" "}
            <strong className="rounded-lg bg-cyan-400/10 px-2 py-0.5 font-bold tabular-nums text-cyan-200">{botAvg}</strong>
          </span>
          <span className="text-xs text-slate-500">20 - 120</span>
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
          whileTap={{ scale: 0.98 }}
          onClick={onAddBot}
          className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-cyan-300/25 bg-cyan-400/[0.08] py-3 text-sm font-semibold text-cyan-100 transition-colors hover:border-cyan-300/45 hover:bg-cyan-400/[0.14] ${FOCUS_RING}`}
        >
          🤖 Bot hinzufügen ({botAvg} AVG)
        </motion.button>
      </div>

      <div className="flex min-h-[72px] flex-wrap items-center gap-2 rounded-2xl border border-dashed border-white/10 bg-white/[0.01] p-4">
        {players.length === 0 ? (
          <p className="w-full text-center text-sm text-slate-500">Noch keine Spieler hinzugefügt.</p>
        ) : (
          players.map((player, idx) => (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              key={idx}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] py-1.5 pl-3.5 pr-2 text-sm font-medium text-slate-100"
            >
              <span>{player.includes("Bot") ? `🤖 ${player}` : `👤 ${player}`}</span>
              <button
                type="button"
                onClick={() => onRemovePlayer(idx)}
                className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-xs text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/60"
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
      <div className="relative space-y-8 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a0e1a]/90 p-6 backdrop-blur-2xl sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-indigo-500/15 blur-[100px]" />
        <div className="relative flex items-start justify-between gap-4 border-b border-white/[0.06] pb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white">{title}</h2>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-400">{subtitle}</p>
          </div>
          <CloseButton onClose={onClose} />
        </div>
        <div className="relative space-y-8">{children}</div>
      </div>
    </motion.div>
  );
}


const CATEGORIES: { id: string; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "classic", label: "Klassiker" },
  { id: "training", label: "Training" },
  { id: "party", label: "Party" },
  { id: "duel", label: "Duell" },
];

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
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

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

  // Neue Spielmodi: Konfigurations-States
  const [atcCfg, setAtcCfg] = useState<AtcConfig>(DEFAULT_ATC);
  const [halveVariant, setHalveVariant] = useState<"classic" | "random">("classic");
  const [halvePenalty, setHalvePenalty] = useState<"halve" | "minus50">("halve");
  const [highCfg, setHighCfg] = useState<HighScoreConfig>(DEFAULT_HIGH);
  const [shanghaiCfg, setShanghaiCfg] = useState<ShanghaiConfig>(DEFAULT_SHANGHAI);
  const [killerCfg, setKillerCfg] = useState<KillerConfig>(DEFAULT_KILLER);
  const [countCfg, setCountCfg] = useState<CountUpConfig>(DEFAULT_COUNTUP);
  const [tttCfg, setTttCfg] = useState<TicTacToeConfig>(DEFAULT_TTT);
  const [pressCfg, setPressCfg] = useState<PressureConfig>(DEFAULT_PRESSURE);
  const [bullCfg, setBullCfg] = useState<BullGroupConfig>(DEFAULT_BULLGROUP);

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
    { id: "x01", title: "X01 MATCH", tag: "Klassisch", desc: "Der Standard. Herunterzählen von Startpunkten bis auf Punkt Null mit Checkout.", active: true, cats: ["classic", "duel"] },
    { id: "bob", title: "BOB'S 27", tag: "Training", desc: "Starte mit 27 Punkten. Treffe die geforderten Doppel um Punkte zu sammeln.", active: true, cats: ["training"] },
    { id: "cricket", title: "CRICKET", tag: "Taktik", desc: "Besetze die Felder 15 bis 20 und das Bullseye vor deinem Gegner.", active: true, cats: ["classic", "duel"] },
    { id: "atc", title: "AROUND THE CLOCK", tag: "Präzision", desc: "Treffe nacheinander alle Segmente von 1 bis 20 und schließe mit Bull ab.", active: true, cats: ["training"] },
    { id: "halve", title: "HALVE-IT", tag: "Party", desc: "Sammle Punkte auf vorgegebene Ziele. Bei Fehlschuss halbiert sich dein Score.", active: true, cats: ["party"] },
    { id: "shanghai", title: "SHANGHAI", tag: "Party", desc: "Runde für Runde ein neues Ziel. Single, Double und Triple in einer Aufnahme beendet das Spiel sofort.", active: true, cats: ["party", "duel"] },
    { id: "highscore", title: "HIGH SCORE", tag: "Power", desc: "Wer erzielt in einer festen Rundenzahl die höchste Punktzahl?", active: true, cats: ["classic"] },
    { id: "killer", title: "KILLER", tag: "Duell", desc: "Werde mit deinem Double zum Killer und nimm den anderen alle Leben ab. Der Letzte gewinnt.", active: true, cats: ["party", "duel"] },
    { id: "countup", title: "COUNT UP", tag: "Power", desc: "Sammle in festen Runden oder bis zum Ziel-Score so viele Punkte wie möglich.", active: true, cats: ["classic", "training"] },
    { id: "tictactoe", title: "TIC-TAC-TOE", tag: "Duell", desc: "Besetze Felder mit deinen Darts und bilde als Erster eine Dreierreihe.", active: true, cats: ["party", "duel"] },
    { id: "pressure", title: "PRESSURE ROUND", tag: "Party", desc: "Das Ziel wechselt nach jedem Dart. Triff in Serie für Bonuspunkte.", active: true, cats: ["party", "training"] },
    { id: "bullgroup", title: "BULL GROUPING", tag: "Präzision", desc: "Alle Darts auf das Bull. Außenbull 1 Punkt, Bullseye 2 Punkte.", active: true, cats: ["training"] },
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
    if (selectedMode === "killer" && players.length < 2) {
      alert("Killer braucht mindestens 2 Spieler oder Bots.");
      return;
    }
    if (selectedMode === "tictactoe" && players.length !== 2) {
      alert("Tic-Tac-Toe wird mit genau 2 Spielern gespielt (Spieler oder Bot).");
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
      ...(isNewMode(selectedMode)
        ? {
            modeConfig:
              selectedMode === "atc"
                ? atcCfg
                : selectedMode === "halve"
                ? ({ variant: halveVariant, penalty: halvePenalty, targets: makeHalveTargets(halveVariant) } as HalveConfig)
                : selectedMode === "highscore"
                ? highCfg
                : selectedMode === "killer"
                ? killerCfg
                : selectedMode === "countup"
                ? countCfg
                : selectedMode === "tictactoe"
                ? tttCfg
                : selectedMode === "pressure"
                ? pressCfg
                : selectedMode === "bullgroup"
                ? bullCfg
                : shanghaiCfg,
          }
        : {}),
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

    if (isNewMode(selectedMode)) {
      router.push(`/dashboard/new-game/${MODE_ROUTE[selectedMode]}/${matchId}`);
    } else if (selectedMode === "bob") {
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
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] pb-36 font-sans text-slate-100 antialiased selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes ng-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        .ng-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(420px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.13), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .ng-card.ng-live:hover::before { opacity: 1 }
        .ng-card::after {
          content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none;
          background: radial-gradient(280px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.8), transparent 65%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor; mask-composite: exclude;
          opacity: 0; transition: opacity .3s;
        }
        .ng-card.ng-live:hover::after { opacity: 1 }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      {/* Hintergrund: feines Raster + ein ruhiger Lichtschein */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-56 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[160px]" />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <Link href="/dashboard" prefetch={true} className={`flex cursor-pointer items-center rounded-xl ${FOCUS_RING}`}>
            <div className="relative h-10 w-36">
              <Image
                src="/logo.png"
                alt="AeroDart Logo"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          </Link>
          <motion.div whileTap={{ scale: 0.96 }}>
            <Link
              href="/dashboard"
              prefetch={true}
              className={`inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white ${FOCUS_RING}`}
            >
              ← Dashboard
            </Link>
          </motion.div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-5xl space-y-10 px-5 py-10 sm:px-8 sm:py-12">
        {/* Titel */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-1 text-xs font-medium text-cyan-100">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400" style={{ animation: "ng-ping 1.8s ease-out infinite" }} />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
            </span>
            Neues Spiel
          </div>
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl">
            Wähle deinen Spielmodus
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-slate-400">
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
                    <OptionButton key={score} active={startScore === score} onClick={() => setStartScore(score)} className="py-5 text-2xl tabular-nums tracking-tight">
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
                    <OptionButton key={mode} active={checkoutMode === mode} onClick={() => setCheckoutMode(mode)} className="py-3.5 text-sm">
                      {mode}
                    </OptionButton>
                  ))}
                </div>
              </div>

              {/* LEGS KONFIGURATION */}
              <div className="space-y-3">
                <SectionLabel step={3}>Leg Modus & Anzahl</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton active={legMode === "First to"} onClick={() => setLegMode("First to")} className="flex items-center justify-between px-4 py-3.5 text-sm">
                    <span>First to...</span>
                    <span className="text-xs font-normal text-slate-400">Fester Modus</span>
                  </OptionButton>
                  <OptionButton active={legMode === "Individuelle Legs"} onClick={() => setLegMode("Individuelle Legs")} className="flex items-center justify-between px-4 py-3.5 text-sm">
                    <span>Individuelle Legs</span>
                    <span className="text-xs font-normal text-slate-400">Popup nach jedem Leg</span>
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
                        <span className="text-sm text-slate-400">Benötigte Legs zum Sieg:</span>
                        <div className="flex gap-1 rounded-2xl bg-white/[0.03] p-1 ring-1 ring-white/[0.06]">
                          {[1, 2, 3, 5, 7].map((num) => (
                            <button
                              type="button"
                              key={num}
                              aria-pressed={targetLegs === num}
                              onClick={() => setTargetLegs(num)}
                              className={`h-10 w-10 cursor-pointer rounded-xl text-sm font-semibold tabular-nums transition-colors ${FOCUS_RING} ${
                                targetLegs === num
                                  ? "bg-white text-slate-950 shadow-[0_6px_20px_-8px_rgba(255,255,255,0.5)]"
                                  : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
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
              <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.06] p-5 text-sm leading-relaxed text-slate-300">
                <strong className="mb-1 block font-semibold text-cyan-100">Regeln:</strong>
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
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Standard Cricket</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Punkte sammeln auf offene Zahlen, solange der Gegner sie nicht geschlossen hat.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={cricketVariant === "cutthroat"}
                    onClick={() => setCricketVariant("cutthroat")}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Cut-Throat Cricket</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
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

        {/* AROUND THE CLOCK KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "atc" && (
            <ConfigShell
              key="atc-config"
              title="Around the Clock Konfigurator"
              subtitle="Triff alle Zahlen der Reihe nach."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Reihenfolge</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={atcCfg.order === "asc"}
                    onClick={() => setAtcCfg({ ...atcCfg, order: "asc" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Aufsteigend</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Von 1 bis 20.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={atcCfg.order === "desc"}
                    onClick={() => setAtcCfg({ ...atcCfg, order: "desc" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Absteigend</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Von 20 bis 1.
                    </div>
                  </OptionButton>
                </div>
              </div>
              <div className="space-y-3">
                <SectionLabel step={2}>Abschluss</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={!atcCfg.bull}
                    onClick={() => setAtcCfg({ ...atcCfg, bull: false })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Ohne Bull</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Wer zuerst alle 20 Zahlen getroffen hat, gewinnt.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={atcCfg.bull}
                    onClick={() => setAtcCfg({ ...atcCfg, bull: true })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Mit Bull</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Nach der letzten Zahl muss noch das Bull getroffen werden.
                    </div>
                  </OptionButton>
                </div>
              </div>
              <div className="space-y-3">
                <SectionLabel step={3}>Treffer-Regel</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={!atcCfg.skip}
                    onClick={() => setAtcCfg({ ...atcCfg, skip: false })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Standard</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Ein Treffer rückt auf das nächste Ziel vor.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={atcCfg.skip}
                    onClick={() => setAtcCfg({ ...atcCfg, skip: true })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Mit Überspringen</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Double überspringt 1 Ziel, Triple überspringt 2 Ziele.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={4}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Around the Clock starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* HALVE-IT KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "halve" && (
            <ConfigShell
              key="halve-config"
              title="Halve-It Konfigurator"
              subtitle="Punkte sammeln, bei Fehlrunde droht der Verlust."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Zielfolge</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={halveVariant === "classic"}
                    onClick={() => setHalveVariant("classic")}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Klassisch</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      20 bis 15, Double 14, Triple 13 und Bull.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={halveVariant === "random"}
                    onClick={() => setHalveVariant("random")}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Zufällig</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      9 zufällige Ziele, bei jedem Start neu gemischt.
                    </div>
                  </OptionButton>
                </div>
              </div>
              <div className="space-y-3">
                <SectionLabel step={2}>Fehlrunde</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={halvePenalty === "halve"}
                    onClick={() => setHalvePenalty("halve")}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Halbieren</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Der Punktestand wird halbiert.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={halvePenalty === "minus50"}
                    onClick={() => setHalvePenalty("minus50")}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Minus 50</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Es werden 50 Punkte abgezogen.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={3}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Halve-It starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* SHANGHAI KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "shanghai" && (
            <ConfigShell
              key="shanghai-config"
              title="Shanghai Konfigurator"
              subtitle="Pro Runde eine Zahl, Shanghai beendet das Spiel."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Länge</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={shanghaiCfg.rounds === 7}
                    onClick={() => setShanghaiCfg({ rounds: 7 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Kurz (1 bis 7)</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      7 Runden, die Zahlen 1 bis 7.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={shanghaiCfg.rounds === 20}
                    onClick={() => setShanghaiCfg({ rounds: 20 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Lang (1 bis 20)</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      20 Runden, die Zahlen 1 bis 20.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={2}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Shanghai starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* HIGH SCORE KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "highscore" && (
            <ConfigShell
              key="highscore-config"
              title="High Score Konfigurator"
              subtitle="Höchste Punktzahl nach festen Runden gewinnt."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Runden</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <OptionButton
                    active={highCfg.rounds === 7}
                    onClick={() => setHighCfg({ ...highCfg, rounds: 7 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">7 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      21 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={highCfg.rounds === 10}
                    onClick={() => setHighCfg({ ...highCfg, rounds: 10 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">10 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      30 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={highCfg.rounds === 15}
                    onClick={() => setHighCfg({ ...highCfg, rounds: 15 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">15 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      45 Darts pro Spieler.
                    </div>
                  </OptionButton>
                </div>
              </div>
              <div className="space-y-3">
                <SectionLabel step={2}>Wertung</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <OptionButton
                    active={highCfg.scoring === "all"}
                    onClick={() => setHighCfg({ ...highCfg, scoring: "all" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Alle Felder</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Jeder Dart zählt.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={highCfg.scoring === "triple"}
                    onClick={() => setHighCfg({ ...highCfg, scoring: "triple" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Nur Triple</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Nur Triple-Treffer zählen.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={highCfg.scoring === "double"}
                    onClick={() => setHighCfg({ ...highCfg, scoring: "double" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Nur Double</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Nur Double-Treffer zählen.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={3}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>High Score starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* KILLER KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "killer" && (
            <ConfigShell
              key="killer-config"
              title="Killer Konfigurator"
              subtitle="Werde Killer und schalte alle Gegner aus."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Leben pro Spieler</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={killerCfg.lives === 3}
                    onClick={() => setKillerCfg({ lives: 3 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">3 Leben</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Kurzes, hartes Spiel.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={killerCfg.lives === 5}
                    onClick={() => setKillerCfg({ lives: 5 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">5 Leben</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Längeres Spiel mit mehr Comebacks.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={2}>Spieler & Bots hinzufügen (mindestens 2)</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Killer starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* COUNT UP KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "countup" && (
            <ConfigShell
              key="countup-config"
              title="Count Up Konfigurator"
              subtitle="Sammle so viele Punkte wie möglich."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Spielende</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={countCfg.end === "rounds"}
                    onClick={() => setCountCfg({ ...countCfg, end: "rounds" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Feste Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Nach der gewählten Rundenzahl gewinnt die höchste Punktzahl.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={countCfg.end === "target"}
                    onClick={() => setCountCfg({ ...countCfg, end: "target" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Ziel-Score</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Endet nach der Runde, in der jemand das Ziel erreicht.
                    </div>
                  </OptionButton>
                </div>
              </div>
              <AnimatePresence initial={false} mode="wait">
                {countCfg.end === "rounds" ? (
                  <motion.div key="cu-rounds" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                    <SectionLabel step={2}>Runden</SectionLabel>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <OptionButton
                    active={countCfg.rounds === 8}
                    onClick={() => setCountCfg({ ...countCfg, rounds: 8 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">8 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      24 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={countCfg.rounds === 10}
                    onClick={() => setCountCfg({ ...countCfg, rounds: 10 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">10 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      30 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={countCfg.rounds === 15}
                    onClick={() => setCountCfg({ ...countCfg, rounds: 15 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">15 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      45 Darts pro Spieler.
                    </div>
                  </OptionButton>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="cu-target" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                    <SectionLabel step={2}>Ziel-Score</SectionLabel>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <OptionButton
                    active={countCfg.target === 300}
                    onClick={() => setCountCfg({ ...countCfg, target: 300 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">300 Punkte</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Schnelle Partie.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={countCfg.target === 500}
                    onClick={() => setCountCfg({ ...countCfg, target: 500 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">500 Punkte</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Mittlere Partie.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={countCfg.target === 1000}
                    onClick={() => setCountCfg({ ...countCfg, target: 1000 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">1000 Punkte</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Lange Partie.
                    </div>
                  </OptionButton>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={3}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Count Up starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* TIC-TAC-TOE KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "tictactoe" && (
            <ConfigShell
              key="tictactoe-config"
              title="Tic-Tac-Toe Konfigurator"
              subtitle="Dreierreihe mit Dartpfeilen."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Felder besetzen</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <OptionButton
                    active={tttCfg.claim === "any"}
                    onClick={() => setTttCfg({ claim: "any" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Jeder Treffer</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Jeder Treffer auf ein freies Feld besetzt es.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={tttCfg.claim === "double"}
                    onClick={() => setTttCfg({ claim: "double" })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">Double oder Triple</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      Nur Double- und Triple-Treffer besetzen ein Feld.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={2}>Spieler & Bots hinzufügen (genau 2)</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Tic-Tac-Toe starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* PRESSURE ROUND KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "pressure" && (
            <ConfigShell
              key="pressure-config"
              title="Pressure Round Konfigurator"
              subtitle="Das Ziel wechselt nach jedem Dart."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Runden</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <OptionButton
                    active={pressCfg.rounds === 5}
                    onClick={() => setPressCfg({ rounds: 5 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">5 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      15 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={pressCfg.rounds === 7}
                    onClick={() => setPressCfg({ rounds: 7 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">7 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      21 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={pressCfg.rounds === 10}
                    onClick={() => setPressCfg({ rounds: 10 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">10 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      30 Darts pro Spieler.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={2}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Pressure Round starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* BULL GROUPING KONFIGURATOR */}
        <AnimatePresence>
          {selectedMode === "bullgroup" && (
            <ConfigShell
              key="bullgroup-config"
              title="Bull Grouping Konfigurator"
              subtitle="Alles auf das Bull."
              onClose={() => setSelectedMode(null)}
            >
              <div className="space-y-3">
                <SectionLabel step={1}>Runden</SectionLabel>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <OptionButton
                    active={bullCfg.rounds === 5}
                    onClick={() => setBullCfg({ rounds: 5 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">5 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      15 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={bullCfg.rounds === 10}
                    onClick={() => setBullCfg({ rounds: 10 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">10 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      30 Darts pro Spieler.
                    </div>
                  </OptionButton>
                  <OptionButton
                    active={bullCfg.rounds === 15}
                    onClick={() => setBullCfg({ rounds: 15 })}
                    className="p-5 text-left"
                  >
                    <div className="text-base font-semibold">15 Runden</div>
                    <div className="mt-1.5 text-sm font-normal leading-relaxed text-slate-400">
                      45 Darts pro Spieler.
                    </div>
                  </OptionButton>
                </div>
              </div>

              {/* SPIELER & BOTS */}
              <div className="space-y-4">
                <SectionLabel step={2}>Spieler & Bots hinzufügen</SectionLabel>
                <PlayerPanel {...playerPanelProps} />
              </div>

              <PrimaryCta onClick={handleStartMatch}>Bull Grouping starten 🎯</PrimaryCta>
            </ConfigShell>
          )}
        </AnimatePresence>

        {/* KATEGORIE-FILTER */}
        <div role="group" aria-label="Spielmodi filtern" className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const count = c.id === "all" ? gameModes.length : gameModes.filter((m) => m.cats.includes(c.id)).length;
            const active = categoryFilter === c.id;
            return (
              <button
                type="button"
                key={c.id}
                aria-pressed={active}
                onClick={() => setCategoryFilter(c.id)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${FOCUS_RING} ${
                  active
                    ? "border-cyan-300/70 bg-cyan-400/[0.14] text-white"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {c.label} <span className="ml-1 tabular-nums text-xs font-medium text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>

        {/* MODUS LISTE */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {gameModes.filter((m) => categoryFilter === "all" || m.cats.includes(categoryFilter)).map((mode, i) => {
            const isSelected = selectedMode === mode.id;
            return (
              <motion.div
                key={mode.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                whileHover={mode.active ? { y: -3 } : {}}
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
                    } else {
                      setSelectedMode(selectedMode === mode.id ? null : mode.id);
                    }
                  }
                }}
                className={`ng-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-7 backdrop-blur-2xl transition-colors duration-300 ${
                  mode.active
                    ? `ng-live cursor-pointer ${
                        isSelected
                          ? "border-cyan-300/60 bg-cyan-400/[0.08]"
                          : "border-white/[0.08] bg-[#0a0e1a]/80 hover:border-white/20"
                      }`
                    : "cursor-not-allowed border-white/[0.05] bg-white/[0.015] opacity-55"
                }`}
              >
                <div className="relative space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-xl font-semibold tracking-tight text-white">
                      {mode.title}
                    </h3>
                    <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-medium text-slate-300">
                      {mode.tag}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-400">{mode.desc}</p>
                </div>

                <div className="relative mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-sm">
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
                        ? "font-semibold text-cyan-300 transition-transform duration-300 group-hover:translate-x-1"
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
