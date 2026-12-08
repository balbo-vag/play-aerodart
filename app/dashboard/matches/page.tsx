"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";
import { getModeLabel } from "@/lib/gameModes";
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

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] pb-36 font-sans text-slate-100 antialiased selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes mp-spin { to { transform: rotate(360deg) } }
        .mp-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(420px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.10), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .mp-card:hover::before { opacity: 1 }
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

      <Sidebar />

      <main className="relative z-10 mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-1 text-xs font-medium text-cyan-100">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
            Historie
          </span>
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl">
            Deine Matches & Historie
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-slate-400">
            Nur Spiele, die mit deinem Account ("{currentUsername || "Lade..."}") absolviert wurden.
          </p>
        </motion.div>

        {/* Filter */}
        {!loading && matches.length > 0 && (
          <div className="flex w-fit gap-1 rounded-2xl bg-white/[0.03] p-1 ring-1 ring-white/[0.06]">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  type="button"
                  key={f.id}
                  aria-pressed={active}
                  onClick={() => setFilter(f.id)}
                  className={`relative flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${focusRing} ${
                    active ? "text-slate-950" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="matches-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-white shadow-[0_6px_20px_-8px_rgba(255,255,255,0.5)]"
                    />
                  )}
                  <span className="relative">{f.label}</span>
                  <span
                    className={`relative rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      active ? "bg-slate-950/10 text-slate-700" : "bg-white/[0.06] text-slate-400"
                    }`}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center gap-4 py-24">
            <span
              className="h-10 w-10 rounded-full border-2 border-white/10 border-t-cyan-400"
              style={{ animation: "mp-spin 1s linear infinite" }}
            />
            <span className="text-sm font-medium text-slate-400">Lade deine Matches...</span>
          </div>
        ) : matches.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-[2rem] border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center"
          >
            <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[80px]" />
            <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-white/[0.05] text-4xl ring-1 ring-white/10">🎯</div>
            <h3 className="relative mt-5 text-xl font-semibold text-white">Noch keine eigenen Matches</h3>
            <p className="relative mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
              Starte ein neues Spiel, um deine Statistiken hier einzusehen.
            </p>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => router.push("/dashboard/new-game")}
              className={`relative mt-6 cursor-pointer rounded-full bg-white px-7 py-3 text-sm font-semibold text-slate-950 shadow-[0_16px_40px_-14px_rgba(255,255,255,0.55)] transition-colors hover:bg-cyan-300 ${focusRing}`}
            >
              Neues Spiel starten
            </motion.button>
          </motion.div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center text-sm text-slate-500">
            Keine Matches in dieser Ansicht.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((match, i) => {
              const mId = match.matchId || match.id;
              const mode = getModeLabel(match);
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
                  whileHover={{ y: -2 }}
                  onMouseMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
                  }}
                  className="mp-card group relative flex flex-col justify-between gap-5 overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0a0e1a]/80 p-5 pl-7 backdrop-blur-xl transition-colors duration-300 hover:border-white/20 sm:flex-row sm:items-center"
                >
                  {/* Status-Streifen */}
                  <span
                    className={`absolute inset-y-4 left-3 w-1 rounded-full ${
                      isCompleted ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                  />

                  <div className="relative min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-1 font-semibold ${
                          isCompleted
                            ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/20"
                            : "bg-amber-400/10 text-amber-200 ring-1 ring-amber-400/20"
                        }`}
                      >
                        {mode} • {isCompleted ? "BEENDET" : "LÄUFT"}
                      </span>
                      <span className="rounded-full bg-white/[0.05] px-2.5 py-1 font-medium text-slate-300 ring-1 ring-white/10">
                        STATS COUNTED
                      </span>
                      <span className="tabular-nums text-slate-500">{dateStr}</span>
                    </div>

                    <h3 className="truncate text-xl font-semibold tracking-tight text-white">
                      {playersText}
                    </h3>

                    {match.winner && (
                      <p className="text-sm text-slate-400">
                        🏆 Gewinner: <strong className="font-semibold text-white">{match.winner}</strong>
                      </p>
                    )}
                  </div>

                  <div className="relative flex shrink-0 items-center gap-2.5">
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
                            className="cursor-pointer rounded-full bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/70"
                          >
                            Sicher löschen?
                          </button>
                          <button
                            onClick={() => setConfirmId(null)}
                            className={`cursor-pointer rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white ${focusRing}`}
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
                          className="cursor-pointer rounded-full border border-white/10 bg-transparent px-4 py-2 text-sm font-medium text-slate-400 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/60"
                        >
                          🗑️ Löschen
                        </motion.button>
                      )}
                    </AnimatePresence>

                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => router.push(`/dashboard/matches/${mId}`)}
                      className={`cursor-pointer rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 ${focusRing}`}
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
