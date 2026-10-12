"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [joinedTournaments, setJoinedTournaments] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState<{ [key: string]: string }>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Turniere und Nutzerdaten laden
  const loadDashboardData = async (userId: string) => {
    // Nur Turniere laden, bei denen die Anmeldephase aktiv ist
    const { data: tournData } = await supabase
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4);

    if (tournData) {
      setTournaments(tournData);
    }

    // Eigene Anmeldungen aus der Datenbank abrufen
    const { data: myParticipations } = await supabase
      .from("tournament_participants")
      .select("tournament_id")
      .eq("user_id", userId);

    if (myParticipations) {
      setJoinedTournaments(myParticipations.map((p) => p.tournament_id));
    }
  };

  useEffect(() => {
    async function initSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session || !session.user) {
        router.push("/login");
        return;
      }

      setUser(session.user);
      await loadDashboardData(session.user.id);
      setLoading(false);
    }

    initSession();

    // Realtime Subscription für sofortige Updates bei Statusänderungen
    const subscription = supabase
      .channel("public:tournaments")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournaments" },
        () => {
          if (user?.id) loadDashboardData(user.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [router, user?.id]);

  // Live-Countdown für verbleibende Anmeldezeit bis zum Start
  useEffect(() => {
    const timer = setInterval(() => {
      const updatedTimeLeft: { [key: string]: string } = {};

      tournaments.forEach((t) => {
        const startTime = t.start_time || t.tournament_start;
        if (!startTime) return;

        const diff = new Date(startTime).getTime() - new Date().getTime();
        if (diff > 0) {
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          updatedTimeLeft[t.id] = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
        } else {
          updatedTimeLeft[t.id] = "Startet...";
        }
      });

      setTimeLeft(updatedTimeLeft);
    }, 1000);

    return () => clearInterval(timer);
  }, [tournaments]);

  // Anmelden / Abmelden Logik
  const toggleRegistration = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault(); // Verhindert die Link-Weiterleitung
    if (!user) return;

    const isJoined = joinedTournaments.includes(tournamentId);

    if (isJoined) {
      await supabase
        .from("tournament_participants")
        .delete()
        .eq("tournament_id", tournamentId)
        .eq("user_id", user.id);

      setJoinedTournaments((prev) => prev.filter((id) => id !== tournamentId));
    } else {
      await supabase
        .from("tournament_participants")
        .insert({ tournament_id: tournamentId, user_id: user.id });

      setJoinedTournaments((prev) => [...prev, tournamentId]);
    }
  };

  // Spotlight-Effekt (nur Darstellung)
  const handleCardMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#02030a] font-sans tracking-wide text-white">
        <style>{`
          @keyframes db-spin { to { transform: rotate(360deg) } }
          @keyframes db-spin-rev { to { transform: rotate(-360deg) } }
          @keyframes db-pulse { 0%,100% { opacity: .5 } 50% { opacity: 1 } }
        `}</style>
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/15 blur-[120px]" style={{ animation: "db-pulse 3s ease-in-out infinite" }} />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative flex flex-col items-center gap-7"
        >
          <div className="relative h-20 w-20">
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan-400 border-r-cyan-400/40" style={{ animation: "db-spin 1.1s linear infinite" }} />
            <div className="absolute inset-3 rounded-full border-2 border-transparent border-b-indigo-400 border-l-indigo-400/40" style={{ animation: "db-spin-rev 1.6s linear infinite" }} />
            <div className="absolute inset-[30px] rounded-full bg-cyan-300 shadow-[0_0_25px_#22d3ee]" style={{ animation: "db-pulse 1.4s ease-in-out infinite" }} />
          </div>
          <span className="text-xs font-light uppercase tracking-[0.3em] text-slate-300">
            Initialisiere AeroDart Quantum...
          </span>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-12 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes db-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes db-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        @keyframes db-shimmer { to { background-position: 200% center } }
        .db-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(360px circle at var(--mx,50%) var(--my,50%), var(--glow, rgba(34,211,238,.16)), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .db-card:hover::before { opacity: 1 }
        .db-card::after {
          content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none;
          background: radial-gradient(260px circle at var(--mx,50%) var(--my,50%), var(--edge, rgba(34,211,238,.85)), transparent 65%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor; mask-composite: exclude;
          opacity: 0; transition: opacity .3s;
        }
        .db-card:hover::after { opacity: 1 }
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
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "db-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "db-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[460px] w-[460px] rounded-full bg-amber-500/[0.06] blur-[160px]" style={{ animation: "db-aurora 30s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      {/* Seitenleiste */}
      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#02030a]/60 px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.35)] backdrop-blur-3xl sm:px-8 sm:py-5">
        <div className="min-w-0">
          <h1 className="font-mono text-xl font-black tracking-[0.12em] text-white">
            DASHBOARD
          </h1>
          <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
            Willkommen zurück! Starte direkt ein neues Spiel oder erkunde Turniere.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-shrink-0 items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            onClick={async () => {
              await supabase.auth.signOut();
              router.push("/login");
            }}
            title="Abmelden"
            className="flex h-10 w-10 flex-shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-red-500/40 bg-gradient-to-r from-red-500/20 via-rose-500/20 to-red-500/20 shadow-[0_0_20px_rgba(239,68,68,0.25)] backdrop-blur-xl transition-all hover:from-red-500/35 hover:to-rose-500/35 hover:shadow-[0_0_30px_rgba(239,68,68,0.45)]"
          >
            <img
              src="/logout.jpg"
              alt="Logout"
              className="h-full w-full object-cover mix-blend-multiply"
            />
          </motion.button>

          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}>
            <Link
              href="/dashboard/fly"
              prefetch={true}
              className="group relative inline-block cursor-pointer overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 px-5 py-2.5 text-xs font-bold text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.15)] backdrop-blur-xl transition-all hover:from-amber-500/30 hover:to-orange-500/30 hover:shadow-[0_0_35px_rgba(245,158,11,0.35)]"
            >
              <span className="relative z-10 flex items-center gap-1.5">
                AEROFLY <span className="font-black text-white">⚡</span>
              </span>
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            </Link>
          </motion.div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl space-y-10 px-6 py-10">
        {/* Begrüßung + Kennzahlen (nur abgeleitet aus vorhandenen States) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"
        >
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300 backdrop-blur-xl">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400" style={{ animation: "db-ping 1.8s ease-out infinite" }} />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
              </span>
              Online
            </div>
            <h2 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Bereit für dein{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: "linear-gradient(90deg,#67e8f9,#3b82f6,#a78bfa,#67e8f9)",
                  backgroundSize: "200% auto",
                  animation: "db-shimmer 6s linear infinite",
                }}
              >
                nächstes Match?
              </span>
            </h2>
          </div>

          <div className="flex gap-3">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-3 backdrop-blur-xl">
              <div className="bg-gradient-to-b from-white to-cyan-200 bg-clip-text text-2xl font-black tabular-nums text-transparent">
                {tournaments.length}
              </div>
              <div className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-slate-500">Turniere</div>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-3 backdrop-blur-xl">
              <div className="bg-gradient-to-b from-white to-amber-200 bg-clip-text text-2xl font-black tabular-nums text-transparent">
                {joinedTournaments.length}
              </div>
              <div className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-slate-500">Meine Anmeldungen</div>
            </div>
          </div>
        </motion.div>

        {/* Action Hero Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Link href="/dashboard/new-game" prefetch={true} className="block">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -5, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onMouseMove={handleCardMove}
              style={{ "--glow": "rgba(34,211,238,.16)", "--edge": "rgba(34,211,238,.85)" } as React.CSSProperties}
              className="db-card group relative min-h-[240px] cursor-pointer overflow-hidden rounded-3xl border border-white/[0.12] bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-cyan-500/[0.06] p-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-2xl transition-all duration-300 hover:border-cyan-400/40 hover:shadow-[0_8px_50px_0_rgba(34,211,238,0.2)]"
            >
              <div className="absolute -bottom-10 -right-10 h-52 w-52 rounded-full bg-cyan-500/10 blur-3xl transition-all duration-500 group-hover:bg-cyan-500/25" />
              {/* Deko: Zielscheibe */}
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 text-cyan-300/[0.12] transition-all duration-700 group-hover:rotate-45 group-hover:text-cyan-300/25" fill="none" stroke="currentColor" strokeWidth="1">
                <circle cx="50" cy="50" r="46" strokeDasharray="2 4" />
                <circle cx="50" cy="50" r="32" />
                <circle cx="50" cy="50" r="18" />
                <circle cx="50" cy="50" r="5" fill="currentColor" />
                <path d="M50 0v22M50 78v22M0 50h22M78 50h22" />
              </svg>
              <div className="relative z-10 flex h-full flex-col justify-between space-y-5">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-cyan-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                  Training & Lokaler Modus
                </span>
                <div>
                  <h3 className="text-3xl font-black tracking-tight text-white transition-colors group-hover:text-cyan-300">
                    JETZT SPIELEN
                  </h3>
                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-300/80">
                    Starte ein Einzelspiel, trainiere gegen intelligente Bots oder
                    spiele lokal mit Freunden.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-cyan-400">
                  <span>Match konfigurieren</span>
                  <span className="transform transition-transform duration-300 group-hover:translate-x-1.5">
                    →
                  </span>
                </div>
              </div>
            </motion.div>
          </Link>

          <Link href="/dashboard/new-game/x01" prefetch={true} className="block">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -5, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onMouseMove={handleCardMove}
              style={{ "--glow": "rgba(129,140,248,.18)", "--edge": "rgba(129,140,248,.9)" } as React.CSSProperties}
              className="db-card group relative min-h-[240px] cursor-pointer overflow-hidden rounded-3xl border border-white/[0.12] bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-indigo-500/[0.07] p-8 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-2xl transition-all duration-300 hover:border-indigo-400/40 hover:shadow-[0_8px_50px_0_rgba(129,140,248,0.22)]"
            >
              <div className="absolute -bottom-10 -right-10 h-52 w-52 rounded-full bg-indigo-500/10 blur-3xl transition-all duration-500 group-hover:bg-indigo-500/25" />
              {/* Deko: Netzwerk */}
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute -right-6 -top-6 h-44 w-44 text-indigo-300/[0.14] transition-all duration-700 group-hover:scale-110 group-hover:text-indigo-300/30" fill="none" stroke="currentColor" strokeWidth="1">
                <circle cx="50" cy="50" r="40" strokeDasharray="2 4" />
                <circle cx="50" cy="12" r="4" fill="currentColor" />
                <circle cx="84" cy="68" r="4" fill="currentColor" />
                <circle cx="16" cy="68" r="4" fill="currentColor" />
                <path d="M50 12L84 68L16 68Z" />
                <circle cx="50" cy="50" r="6" />
              </svg>
              <div className="relative z-10 flex h-full flex-col justify-between space-y-5">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-indigo-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
                  Online Rangliste
                </span>
                <div>
                  <h3 className="text-3xl font-black tracking-tight text-white transition-colors group-hover:text-indigo-300">
                    GEGNER FINDEN
                  </h3>
                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-300/80">
                    Finde weltweite Online-Gegner, die perfekt zu deinem aktuellen
                    Elo-Niveau passen.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-indigo-400">
                  <span>In Queue einreihen</span>
                  <span className="transform transition-transform duration-300 group-hover:translate-x-1.5">
                    →
                  </span>
                </div>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* Turniere Sektion */}
        <div className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 shadow-[0_0_12px_rgba(251,191,36,0.6)]" />
                <h2 className="text-lg font-bold tracking-tight text-white">
                  Aktuelle Anmeldungen
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Sichere dir vor Start deinen Platz. Bereits gestartete Turniere sind nur per Direktlink erreichbar.
              </p>
            </div>
            <Link
              href="/dashboard/tournaments"
              prefetch={true}
              className="flex-shrink-0 cursor-pointer rounded-xl border border-cyan-500/20 bg-cyan-500/[0.07] px-3.5 py-2 text-xs font-medium text-cyan-400 transition-all hover:border-cyan-400/40 hover:bg-cyan-500/15 hover:text-cyan-300"
            >
              Alle anzeigen →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tournaments.length === 0 ? (
              <div className="col-span-2 rounded-3xl border border-dashed border-white/[0.1] bg-white/[0.02] p-10 text-center backdrop-blur-xl">
                <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-xl">
                  🏆
                </div>
                <p className="font-mono text-xs text-slate-400">
                  Derzeit stehen keine offenen Anmeldungen bereit. Das nächste Turnier öffnet in Kürze!
                </p>
              </div>
            ) : (
              tournaments.map((t, i) => {
                const isJoined = joinedTournaments.includes(t.id);
                return (
                  <Link key={t.id} href={`/dashboard/tournaments/${t.id}`} prefetch={true} className="block">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 * i, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      onMouseMove={handleCardMove}
                      style={{ "--glow": "rgba(245,158,11,.14)", "--edge": "rgba(245,158,11,.85)" } as React.CSSProperties}
                      className={`db-card group relative flex h-full cursor-pointer flex-col justify-between space-y-4 overflow-hidden rounded-3xl border p-6 shadow-xl backdrop-blur-2xl transition-colors duration-300 ${
                        isJoined
                          ? "border-emerald-400/30 bg-emerald-400/[0.04]"
                          : "border-white/[0.08] bg-white/[0.04] hover:border-amber-500/40"
                      }`}
                    >
                      <div className="relative space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-medium tabular-nums text-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.12)]">
                            ⏱ Start in: {timeLeft[t.id] || "--:--"}
                          </span>
                          <span className="flex items-center gap-1.5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-[11px] font-medium text-cyan-400">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                            Anmeldung offen
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-white transition-colors group-hover:text-amber-300">
                          {t.title}
                        </h4>
                        <p className="font-mono text-xs text-slate-400">
                          Format: {t.format}
                        </p>
                      </div>

                      <div className="relative flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                        <span className="text-xs text-slate-500">
                          Min. {t.min_players || 4} Spieler
                        </span>
                        <button
                          onClick={(e) => toggleRegistration(e, t.id)}
                          className={`cursor-pointer rounded-xl px-4 py-2 font-mono text-xs font-bold transition-all active:scale-95 ${
                            isJoined
                              ? "border border-red-500/40 bg-red-500/20 text-red-300 hover:bg-red-500/30"
                              : "bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow-[0_0_20px_rgba(251,191,36,0.35)] hover:shadow-[0_0_30px_rgba(251,191,36,0.55)]"
                          }`}
                        >
                          {isJoined ? "Abmelden" : "Jetzt Anmelden"}
                        </button>
                      </div>
                    </motion.div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Profil Modal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={user}
      />
    </div>
  );
}
