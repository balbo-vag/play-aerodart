"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";
import { syncProfileStats } from "@/lib/stats";

type FilterId = "all" | "completed" | "running";

export default function MatchesPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);

  // Nur Darstellung
  const [filter, setFilter] = useState<FilterId>("all");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    async function loadUserAndMatches() {
      setLoading(true);

      // 1. Eingeloggten User abrufen
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.push("/login");
        return;
      }

      const uid = session.user.id;
      setCurrentUserId(uid);

      // 2. Profil abrufen, um den aktuellen Usernamen für den Namensabgleich zu kennen
      const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", uid)
        .maybeSingle();

      const username =
        profile?.username ||
        session.user.user_metadata?.username ||
        session.user.email?.split("@")[0] ||
        "";

      setCurrentUsername(username);

      // 3. Matches DIREKT aus Supabase (Tabelle matches) laden
      let userMatches: any[] = [];

      const { data: dbMatches, error } = await supabase
        .from("matches")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false });

      if (!error && dbMatches && dbMatches.length > 0) {
        // Da die Match-Daten als JSONB in 'match_data' gespeichert sind, 
        // mappen wir sie so, dass die UI direkt damit arbeiten kann:
        userMatches = dbMatches.map((row: any) => {
          // Falls row.match_data ein Objekt ist, geben wir es zurück 
          // und sichern ab, dass die Supabase-ID/user_id übernommen wird
          return {
            ...(typeof row.match_data === "object" ? row.match_data : {}),
            matchId: row.id || row.match_data?.matchId,
            userId: row.user_id,
          };
        });

        // Optional: Direkt in den LocalStorage spiegeln, damit der Cache wieder voll ist
        localStorage.setItem("aerodart_match_history", JSON.stringify(userMatches));
      } else {
        // Fallback: Nur wenn Supabase gar nichts liefert, den LocalStorage nehmen
        const localHistory = JSON.parse(
          localStorage.getItem("aerodart_match_history") || "[]"
        );

        userMatches = localHistory.filter((m: any) => {
          if (m.userId && m.userId === uid) return true;
          if (
            username &&
            Array.isArray(m.players) &&
            m.players.some(
              (p: string) => p.toLowerCase() === username.toLowerCase()
            )
          ) {
            return true;
          }
          return false;
        });
      }

      setMatches(userMatches);
      setLoading(false);
    }

    loadUserAndMatches();
  }, [router]);
  
// Match löschen
  const handleDeleteMatch = async (matchId: string) => {
    console.log("Versuche Match zu löschen mit ID:", matchId);

    // LocalStorage aufräumen
    const localHistory = JSON.parse(
      localStorage.getItem("aerodart_match_history") || "[]"
    );
    const updatedLocal = localHistory.filter((m: any) => m.matchId !== matchId && m.id !== matchId);
    localStorage.setItem("aerodart_match_history", JSON.stringify(updatedLocal));

    // Supabase DB aufräumen
    const { data, error } = await supabase
      .from("matches")
      .delete()
      .eq("id", matchId)
      .select(); // .select() gibt zurück, ob tatsächlich eine Zeile gelöscht wurde

    console.log("Supabase Delete Ergebnis:", { data, error });

    if (error) {
      console.error("Supabase Löschfehler:", error.message);
    }

    // State aktualisieren
    setMatches((prev) => prev.filter((m) => m.matchId !== matchId && m.id !== matchId));

    // Statistiken im Profil neu berechnen
    if (currentUserId) {
      await syncProfileStats(currentUserId, currentUsername || "Spieler");
    }
  };

  const completedCount = matches.filter((m) => m.status === "completed").length;
  const runningCount = matches.length - completedCount;

  const filtered = matches.filter((m) => {
    if (filter === "completed") return m.status === "completed";
    if (filter === "running") return m.status !== "completed";
    return true;
  });

  const FILTERS: { id: FilterId; label: string; count: number }[] = [
    { id: "all", label: "Alle", count: matches.length },
    { id: "completed", label: "Beendet", count: completedCount },
    { id: "running", label: "Läuft", count: runningCount },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-36 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes mp-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes mp-shimmer { to { background-position: 200% center } }
        @keyframes mp-pulse { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
        @keyframes mp-spin { to { transform: rotate(360deg) } }
        .mp-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(360px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.13), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .mp-card:hover::before { opacity: 1 }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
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
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "mp-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "mp-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      <Sidebar />

      <main className="relative z-10 mx-auto max-w-5xl space-y-7 px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-3"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300 backdrop-blur-xl">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" />
            Historie
          </span>
          <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
            Deine{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: "linear-gradient(90deg,#67e8f9,#3b82f6,#a78bfa,#67e8f9)",
                backgroundSize: "200% auto",
                animation: "mp-shimmer 6s linear infinite",
              }}
            >
              Matches
            </span>{" "}
            & Historie
          </h1>
          <p className="text-xs text-slate-400">
            Nur Spiele, die mit deinem Account ("{currentUsername || "Lade..."}") absolviert wurden.
          </p>
        </motion.div>

        {/* Filter */}
        {!loading && matches.length > 0 && (
          <div className="flex w-fit gap-1.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1.5 backdrop-blur-2xl">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`relative flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 font-mono text-xs font-bold transition-colors ${
                    active ? "text-cyan-300" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="matches-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl border border-cyan-400/35 bg-cyan-400/10 shadow-[0_0_22px_rgba(34,211,238,0.18)]"
                    />
                  )}
                  <span className="relative">{f.label}</span>
                  <span className="relative rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] tabular-nums">{f.count}</span>
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center gap-5 py-20">
            <div className="relative h-14 w-14">
              <div className="absolute inset-0 rounded-full border-2 border-transparent border-r-cyan-400/40 border-t-cyan-400" style={{ animation: "mp-spin 1.1s linear infinite" }} />
              <div className="absolute inset-[22px] rounded-full bg-cyan-300 shadow-[0_0_18px_#22d3ee]" style={{ animation: "mp-pulse 1.4s ease-in-out infinite" }} />
            </div>
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-cyan-400">Lade deine Matches...</span>
          </div>
        ) : matches.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative space-y-3 overflow-hidden rounded-3xl border border-dashed border-white/10 bg-white/[0.02] p-12 text-center backdrop-blur-xl"
          >
            <div className="pointer-events-none absolute -top-16 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[70px]" />
            <span className="relative text-5xl">🎯</span>
            <h3 className="relative text-lg font-bold text-white">Noch keine eigenen Matches</h3>
            <p className="relative text-xs text-slate-400">
              Starte ein neues Spiel, um deine Statistiken hier einzusehen.
            </p>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => router.push("/dashboard/new-game")}
              className="relative mt-2 cursor-pointer rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.35)] transition-shadow hover:shadow-[0_0_42px_rgba(34,211,238,0.55)]"
            >
              Neues Spiel starten
            </motion.button>
          </motion.div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] p-10 text-center font-mono text-xs text-slate-500">
            Keine Matches in dieser Ansicht.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((match, i) => {
              const mId = match.matchId || match.id;
              const mode = match.startScore ? `X01 (${match.startScore})` : "Match";
              const dateStr = match.createdAt
                ? new Date(match.createdAt).toLocaleDateString("de-DE")
                : match.created_at
                ? new Date(match.created_at).toLocaleDateString("de-DE")
                : "29.9.2026";

              const playersText = Array.isArray(match.players)
                ? match.players.join(" vs. ")
                : `${match.player1 || "Spieler 1"} vs. ${match.player2 || "Spieler 2"}`;

              const isCompleted = match.status === "completed";
              const isConfirming = confirmId === mId;

              return (
                <motion.div
                  key={mId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -3 }}
                  onMouseMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
                  }}
                  className="mp-card group relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl transition-colors duration-300 hover:border-cyan-500/30 sm:flex-row sm:items-center"
                >
                  {/* Status-Streifen */}
                  <span
                    className={`absolute inset-y-0 left-0 w-1 ${
                      isCompleted
                        ? "bg-gradient-to-b from-emerald-300 to-cyan-400 shadow-[0_0_14px_rgba(52,211,153,0.6)]"
                        : "bg-gradient-to-b from-amber-300 to-orange-500 shadow-[0_0_14px_rgba(251,191,36,0.6)]"
                    }`}
                  />

                  <div className="relative min-w-0 space-y-2 pl-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-bold text-cyan-300">
                        {mode} • {isCompleted ? "BEENDET" : "LÄUFT"}
                      </span>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-bold text-amber-300">
                        STATS COUNTED
                      </span>
                      <span className="text-slate-400">{dateStr}</span>
                    </div>

                    <h3 className="truncate text-lg font-bold text-white transition-colors group-hover:text-cyan-300">
                      {playersText}
                    </h3>

                    {match.winner && (
                      <p className="font-mono text-xs text-amber-400">
                        🏆 Gewinner: <strong className="text-white">{match.winner}</strong>
                      </p>
                    )}
                  </div>

                  <div className="relative flex shrink-0 items-center gap-3">
                    <AnimatePresence mode="wait" initial={false}>
                      {isConfirming ? (
                        <motion.div
                          key="confirm"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          className="flex items-center gap-2"
                        >
                          <button
                            onClick={() => {
                              setConfirmId(null);
                              handleDeleteMatch(mId);
                            }}
                            className="cursor-pointer rounded-xl border border-rose-400/60 bg-rose-500/30 px-3.5 py-2 text-xs font-bold text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.3)] transition-all hover:bg-rose-500/50"
                          >
                            Sicher löschen?
                          </button>
                          <button
                            onClick={() => setConfirmId(null)}
                            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 transition-all hover:bg-white/10"
                          >
                            Abbrechen
                          </button>
                        </motion.div>
                      ) : (
                        <motion.button
                          key="delete"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setConfirmId(mId)}
                          className="cursor-pointer rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300 transition-all hover:bg-rose-500/20 hover:shadow-[0_0_20px_rgba(244,63,94,0.2)]"
                        >
                          🗑️ Löschen
                        </motion.button>
                      )}
                    </AnimatePresence>

                    <motion.button
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => router.push(`/dashboard/matches/${mId}`)}
                      className="cursor-pointer rounded-xl border border-cyan-500/40 bg-slate-900 px-4 py-2 font-mono text-xs font-bold text-cyan-300 transition-all hover:bg-cyan-400 hover:text-slate-950 hover:shadow-[0_0_25px_rgba(34,211,238,0.45)]"
                    >
                      Details ➔
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
