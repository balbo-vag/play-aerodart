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
import BottomNav from "@/components/BottomNav";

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
      <div className="flex min-h-screen items-center justify-center bg-[#05070f] font-sans text-slate-300">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400 motion-reduce:animate-none" />
          <span className="text-sm font-medium tracking-wide">Initialisiere AeroDart Quantum...</span>
        </div>
      </div>
    );
  }

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";
  const tierColor = `rgb(${currentTier.rgb})`;
  const tierProgress = Math.min(
    100,
    Math.max(0, ((userElo - currentTier.min) / Math.max(1, currentTier.max - currentTier.min)) * 100)
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] pb-16 font-sans text-slate-100 antialiased selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        .db-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(420px circle at var(--mx,50%) var(--my,50%), var(--glow, rgba(34,211,238,.14)), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .db-card:hover::before { opacity: 1 }
        .db-card::after {
          content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none;
          background: radial-gradient(280px circle at var(--mx,50%) var(--my,50%), var(--edge, rgba(34,211,238,.8)), transparent 65%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor; mask-composite: exclude;
          opacity: 0; transition: opacity .3s;
        }
        .db-card:hover::after { opacity: 1 }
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

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header: Freunde links, Rang / Logout / AeroFly rechts */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <Link href="/dashboard/friends" prefetch={true} className={`rounded-2xl ${focusRing}`}>
            <motion.div
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              className="group flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] transition-colors hover:border-cyan-400/40 hover:bg-cyan-400/10"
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
            </motion.div>
          </Link>

          <div className="flex items-center gap-2.5">
            {/* Rang-Button (klickbar zur Rangseite) */}
            <Link href="/dashboard/ranking" prefetch={true} className={`rounded-2xl ${focusRing}`}>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] py-1.5 pl-1.5 pr-4 transition-colors hover:border-white/20 hover:bg-white/[0.07]"
              >
                <span
                  className="grid h-8 w-8 place-items-center rounded-xl text-base"
                  style={{ backgroundColor: `rgba(${currentTier.rgb},0.15)`, boxShadow: `inset 0 0 0 1px rgba(${currentTier.rgb},0.35)` }}
                >
                  {currentTier.icon}
                </span>
                <div className="text-left leading-tight">
                  <div className="text-[11px] text-slate-400">Aktueller Rang</div>
                  <div className="text-sm font-semibold" style={{ color: tierColor }}>
                    {currentTier.name} <span className="font-normal tabular-nums text-slate-300">({userElo} ELO)</span>
                  </div>
                </div>
              </motion.div>
            </Link>

            {/* Logout Button */}
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={async () => {
                await supabase.auth.signOut();
                router.push("/login");
              }}
              title="Ausloggen"
              className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 ${focusRing}`}
            >
              <div className="relative h-5 w-5">
                <Image src="/ausloggen.png" alt="Ausloggen" fill className="object-contain" />
              </div>
            </motion.button>

            {/* AeroFly Button */}
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}>
              <Link
                href="/dashboard/fly"
                prefetch={true}
                className={`inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-4 text-sm font-bold text-slate-950 shadow-[0_10px_30px_-10px_rgba(251,146,60,0.8)] transition-[filter] hover:brightness-110 ${focusRing}`}
              >
                AEROFLY <span>⚡</span>
              </Link>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl space-y-12 px-5 py-10 sm:px-8 sm:py-12">
        {/* Begrüßung + Kennzahlen */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end"
        >
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-1 text-xs font-medium text-emerald-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Online
            </div>
            <h2 className="max-w-xl text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl">
              Bereit für dein nächstes Match?
            </h2>

            {/* Rang-Fortschritt */}
            <div className="max-w-sm space-y-2 pt-1">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-medium" style={{ color: tierColor }}>
                  {currentTier.icon} {currentTier.name}
                </span>
                <span className="tabular-nums text-slate-500">
                  {userElo} / {currentTier.max} ELO
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${tierProgress}%`, backgroundColor: tierColor, boxShadow: `0 0 12px rgba(${currentTier.rgb},0.6)` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-auto">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-6 py-4">
              <div className="text-4xl font-bold tabular-nums tracking-tight text-white">{tournaments.length}</div>
              <div className="mt-1 text-xs text-slate-400">Turniere</div>
            </div>
            <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[0.04] px-6 py-4">
              <div className="text-4xl font-bold tabular-nums tracking-tight text-amber-200">{joinedTournaments.length}</div>
              <div className="mt-1 text-xs text-slate-400">Meine Anmeldungen</div>
            </div>
          </div>
        </motion.section>

        {/* Action Hero Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Link href="/dashboard/new-game" prefetch={true} className={`block rounded-[2rem] ${focusRing}`}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.6 }}
              whileHover={{ y: -4 }}
              onMouseMove={handleCardMove}
              style={{ "--glow": "rgba(34,211,238,.14)", "--edge": "rgba(34,211,238,.8)" } as any}
              className="db-card group relative min-h-[280px] cursor-pointer overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-8 backdrop-blur-2xl"
            >
              {/* Dartscheiben-Motiv */}
              <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 opacity-60 transition-transform duration-700 group-hover:rotate-[18deg]">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{ background: "repeating-conic-gradient(from 9deg, rgba(34,211,238,0.10) 0deg 18deg, transparent 18deg 36deg)" }}
                />
                <div className="absolute inset-[18%] rounded-full border border-cyan-300/15" />
                <div className="absolute inset-[34%] rounded-full border border-cyan-300/15" />
                <div className="absolute inset-[46%] rounded-full bg-cyan-400/40 shadow-[0_0_30px_rgba(34,211,238,0.6)]" />
              </div>

              <div className="relative z-10 flex h-full min-h-[216px] flex-col justify-between gap-6">
                <span className="inline-flex w-fit items-center rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200">
                  Training & Lokaler Modus
                </span>
                <div>
                  <h3 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">JETZT SPIELEN</h3>
                  <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
                    Starte ein Einzelspiel, trainiere gegen intelligente Bots oder spiele lokal mit Freunden.
                  </p>
                </div>
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition-colors group-hover:bg-cyan-300">
                  <span>Match konfigurieren</span> →
                </div>
              </div>
            </motion.div>
          </Link>

          <Link href="/dashboard/play-online" prefetch={true} className={`block rounded-[2rem] ${focusRing}`}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              whileHover={{ y: -4 }}
              onMouseMove={handleCardMove}
              style={{ "--glow": "rgba(129,140,248,.16)", "--edge": "rgba(129,140,248,.85)" } as any}
              className="db-card group relative min-h-[280px] cursor-pointer overflow-hidden rounded-[2rem] border border-white/[0.08] bg-gradient-to-br from-indigo-500/[0.14] to-[#0a0e1a]/80 p-8 backdrop-blur-2xl"
            >
              {/* Radar-Motiv */}
              <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 opacity-70">
                <div className="absolute inset-0 rounded-full border border-indigo-300/15" />
                <div className="absolute inset-[18%] rounded-full border border-indigo-300/15" />
                <div className="absolute inset-[36%] rounded-full border border-indigo-300/15" />
                <div
                  className="absolute inset-0 rounded-full opacity-0 transition-opacity duration-500 group-hover:animate-[spin_3s_linear_infinite] group-hover:opacity-100 motion-reduce:animate-none"
                  style={{ background: "conic-gradient(from 0deg, rgba(129,140,248,0.35), transparent 80deg)" }}
                />
              </div>

              <div className="relative z-10 flex h-full min-h-[216px] flex-col justify-between gap-6">
                <span className="inline-flex w-fit items-center rounded-full border border-indigo-400/25 bg-indigo-400/10 px-3 py-1 text-xs font-medium text-indigo-200">
                  Online Rangliste
                </span>
                <div>
                  <h3 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">GEGNER FINDEN</h3>
                  <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
                    Finde weltweite Online-Gegner, die perfekt zu deinem aktuellen Elo-Niveau passen.
                  </p>
                </div>
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-indigo-400 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors group-hover:bg-indigo-300">
                  <span>In Queue einreihen</span> →
                </div>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* Turniere Sektion */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight text-white">Aktuelle Anmeldungen</h2>
            <Link
              href="/dashboard/tournaments"
              prefetch={true}
              className={`rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white ${focusRing}`}
            >
              Alle anzeigen →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tournaments.length === 0 ? (
              <div className="col-span-2 rounded-[2rem] border border-dashed border-white/10 bg-white/[0.02] p-12 text-center">
                <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.04] text-2xl">🏁</div>
                <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-400">
                  Derzeit stehen keine offenen Anmeldungen bereit. Das nächste Turnier öffnet in Kürze!
                </p>
              </div>
            ) : (
              tournaments.map((t, i) => {
                const isJoined = joinedTournaments.includes(t.id);
                return (
                  <Link
                    key={t.id}
                    href={`/dashboard/tournaments/${t.id}`}
                    prefetch={true}
                    className={`block rounded-3xl ${focusRing}`}
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 * i }}
                      style={{ "--glow": "rgba(251,191,36,.10)", "--edge": "rgba(251,191,36,.7)" } as any}
                      className={`db-card group relative flex h-full cursor-pointer flex-col justify-between gap-6 overflow-hidden rounded-3xl border p-6 backdrop-blur-2xl ${
                        isJoined ? "border-emerald-400/30 bg-emerald-400/[0.05]" : "border-white/[0.08] bg-[#0a0e1a]/80"
                      }`}
                    >
                      <div className="relative flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-2">
                          {isJoined && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                              ✓ Angemeldet
                            </span>
                          )}
                          <h4 className="text-lg font-semibold leading-snug text-white transition-colors group-hover:text-amber-200">
                            {t.title}
                          </h4>
                        </div>
                        <div className="shrink-0 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] px-3.5 py-2 text-right">
                          <div className="text-[11px] text-amber-200/70">⏱ Start in:</div>
                          <div className="text-xl font-bold tabular-nums tracking-tight text-amber-200">
                            {timeLeft[t.id] || "--:--"}
                          </div>
                        </div>
                      </div>
                      <div className="relative flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                        <span className="text-sm text-slate-500">Min. {t.min_players || 4} Spieler</span>
                        <button
                          onClick={(e) => toggleRegistration(e, t.id)}
                          className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors ${focusRing} ${
                            isJoined
                              ? "border border-white/15 text-slate-300 hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
                              : "bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 hover:brightness-110"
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
        </section>
      </main>

      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={user}
      />
          {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}