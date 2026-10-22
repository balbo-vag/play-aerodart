/* ------------------------------------------------------------------ */
/*  DASHBOARD PAGE - AERODART                                         */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

const TIERS = [
  { name: "Newcomer", min: 0, max: 1000, rgb: "200,201,230", icon: "☘️" },
  { name: "Recruit", min: 1001, max: 1200, rgb: "203,213,225", icon: "🥈" },
  { name: "Gold", min: 1201, max: 1700, rgb: "251,191,36", icon: "✨" },
  { name: "Platin", min: 1701, max: 2300, rgb: "94,234,212", icon: "💎" },
  { name: "Diamant", min: 2301, max: 3500, rgb: "103,232,249", icon: "👑" },
  { name: "Grinder", min: 3501, max: 7500, rgb: "103,232,249", icon: "🎯" },
  { name: "Professional", min: 7501, max: 99999, rgb: "103,232,249", icon: "🏅" },
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userElo, setUserElo] = useState<number>(1000);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [joinedTournaments, setJoinedTournaments] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState<{ [key: string]: string }>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async (userId: string) => {
    const { data: tournData } = await supabase
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4);

    if (tournData) {
      setTournaments(tournData);
    }

    const { data: myParticipations } = await supabase
      .from("tournament_participants")
      .select("tournament_id")
      .eq("user_id", userId);

    if (myParticipations) {
      setJoinedTournaments(myParticipations.map((p) => p.tournament_id));
    }

    // ELO aus Profiles laden
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    const resolvedElo =
      profile?.elo ??
      profile?.elo_rating ??
      profile?.rating ??
      1000;

    setUserElo(Number(resolvedElo));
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

  const toggleRegistration = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault();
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

  const handleCardMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const currentTier = TIERS.find((t) => userElo >= t.min && userElo <= t.max) || TIERS[0];

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#02030a] font-sans tracking-wide text-white">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/15 blur-[120px]" />
        <span className="text-xs font-light uppercase tracking-[0.3em] text-slate-300">
          Initialisiere AeroDart Quantum...
        </span>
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
      `}</style>

      {/* Hintergrund */}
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
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header mit Freunden-Logo links & Rang / AeroFly / Logout rechts */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.08] bg-[#02030a]/60 px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.35)] backdrop-blur-3xl sm:px-8 sm:py-5">
        {/* Links: Freunde-Logo mit schickem, seriösen Rahmen */}
        <Link href="/dashboard/friends" prefetch={true}>
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="group relative flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/20 via-black/40 to-indigo-500/20 p-2 shadow-[0_0_20px_rgba(34,211,238,0.2)] backdrop-blur-xl transition-all hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(34,211,238,0.4)]"
            title="Freunde"
          >
            <div className="relative h-6 w-6">
              <Image
                src="/friends.png"
                alt="Freunde"
                fill
                className="object-contain transition-transform duration-300 group-hover:scale-110"
              />
            </div>
            <div className="absolute inset-0 rounded-2xl border border-white/10 pointer-events-none" />
          </motion.div>
        </Link>

        {/* Rechts: Rang-Button, Logout & AeroFly */}
        <div className="flex items-center gap-3">
          {/* Rang-Button (klickbar zur Rangseite) */}
          <Link href="/dashboard/ranking" prefetch={true}>
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl transition-all hover:bg-cyan-500/20 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)] cursor-pointer"
            >
              <span className="text-lg">{currentTier.icon}</span>
              <div className="text-left font-mono">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Aktueller Rang</div>
                <div className="text-xs font-bold text-cyan-300">
                  {currentTier.name} <span className="text-white font-normal">({userElo} ELO)</span>
                </div>
              </div>
            </motion.div>
          </Link>

          {/* Logout Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={async () => {
              await supabase.auth.signOut();
              router.push("/login");
            }}
            title="Ausloggen"
            className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 shadow-[0_0_20px_rgba(244,63,94,0.15)] backdrop-blur-xl transition-all hover:bg-rose-500/20 hover:shadow-[0_0_30px_rgba(244,63,94,0.3)]"
          >
            <div className="relative h-5 w-5">
              <Image src="/ausloggen.png" alt="Ausloggen" fill className="object-contain" />
            </div>
          </motion.button>

          {/* AeroFly Button */}
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}>
            <Link
              href="/dashboard/fly"
              prefetch={true}
              className="group relative inline-block cursor-pointer overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 px-5 py-2.5 text-xs font-bold text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.15)] backdrop-blur-xl transition-all hover:from-amber-500/30 hover:to-orange-500/30 hover:shadow-[0_0_35px_rgba(245,158,11,0.35)]"
            >
              <span className="relative z-10 flex items-center gap-1.5">
                AEROFLY <span className="font-black text-white">⚡</span>
              </span>
            </Link>
          </motion.div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl space-y-10 px-6 py-10">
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
              transition={{ delay: 0.1, duration: 0.6 }}
              whileHover={{ y: -5, scale: 1.01 }}
              onMouseMove={handleCardMove}
              style={{ "--glow": "rgba(34,211,238,.16)", "--edge": "rgba(34,211,238,.85)" } as React.CSSProperties}
              className="db-card group relative min-h-[240px] cursor-pointer overflow-hidden rounded-3xl border border-white/[0.12] bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-cyan-500/[0.06] p-8 backdrop-blur-2xl"
            >
              <div className="relative z-10 flex h-full flex-col justify-between space-y-5">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-300">
                  Training & Lokaler Modus
                </span>
                <div>
                  <h3 className="text-3xl font-black tracking-tight text-white group-hover:text-cyan-300">
                    JETZT SPIELEN
                  </h3>
                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-300/80">
                    Starte ein Einzelspiel, trainiere gegen intelligente Bots oder spiele lokal mit Freunden.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-cyan-400">
                  <span>Match konfigurieren</span> →
                </div>
              </div>
            </motion.div>
          </Link>

          <Link href="/dashboard/new-game" prefetch={true} className="block">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              whileHover={{ y: -5, scale: 1.01 }}
              onMouseMove={handleCardMove}
              style={{ "--glow": "rgba(129,140,248,.18)", "--edge": "rgba(129,140,248,.9)" } as React.CSSProperties}
              className="db-card group relative min-h-[240px] cursor-pointer overflow-hidden rounded-3xl border border-white/[0.12] bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-indigo-500/[0.07] p-8 backdrop-blur-2xl"
            >
              <div className="relative z-10 flex h-full flex-col justify-between space-y-5">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-300">
                  Online Rangliste
                </span>
                <div>
                  <h3 className="text-3xl font-black tracking-tight text-white group-hover:text-indigo-300">
                    GEGNER FINDEN
                  </h3>
                  <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-300/80">
                    Finde weltweite Online-Gegner, die perfekt zu deinem aktuellen Elo-Niveau passen.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-indigo-400">
                  <span>In Queue einreihen</span> →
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
                <span className="h-5 w-1 rounded-full bg-gradient-to-b from-amber-300 to-orange-500" />
                <h2 className="text-lg font-bold tracking-tight text-white">Aktuelle Anmeldungen</h2>
              </div>
            </div>
            <Link
              href="/dashboard/tournaments"
              prefetch={true}
              className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.07] px-3.5 py-2 text-xs font-medium text-cyan-400 hover:bg-cyan-500/15"
            >
              Alle anzeigen →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tournaments.length === 0 ? (
              <div className="col-span-2 rounded-3xl border border-dashed border-white/[0.1] bg-white/[0.02] p-10 text-center">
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
                      transition={{ delay: 0.08 * i }}
                      className={`db-card group relative flex h-full cursor-pointer flex-col justify-between space-y-4 overflow-hidden rounded-3xl border p-6 backdrop-blur-2xl ${
                        isJoined ? "border-emerald-400/30 bg-emerald-400/[0.04]" : "border-white/[0.08] bg-white/[0.04]"
                      }`}
                    >
                      <div className="relative space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-1 font-mono text-[11px] text-amber-300">
                            ⏱ Start in: {timeLeft[t.id] || "--:--"}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-white group-hover:text-amber-300">{t.title}</h4>
                      </div>
                      <div className="relative flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                        <span className="text-xs text-slate-500">Min. {t.min_players || 4} Spieler</span>
                        <button
                          onClick={(e) => toggleRegistration(e, t.id)}
                          className={`rounded-xl px-4 py-2 font-mono text-xs font-bold transition-all ${
                            isJoined
                              ? "border border-red-500/40 bg-red-500/20 text-red-300 hover:bg-red-500/30"
                              : "bg-gradient-to-r from-amber-400 to-orange-500 text-black hover:shadow-[0_0_30px_rgba(251,191,36,0.55)]"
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

      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={user}
      />
    </div>
  );
}