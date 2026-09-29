"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

export default function MatchesPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);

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

      // 3. Matches aus Supabase ODER LocalStorage laden
      let userMatches: any[] = [];

      // Versuche Supabase-Matches zu laden (falls in DB gespeichert)
      const { data: dbMatches, error } = await supabase
        .from("matches")
        .select("*")
        .or(`user_id.eq.${uid},player_ids.cs.{${uid}}`)
        .order("created_at", { ascending: false });

      if (!error && dbMatches && dbMatches.length > 0) {
        userMatches = dbMatches;
      } else {
        // Fallback: LocalStorage laden & streng nach User-ID oder Spielername filtern
        const localHistory = JSON.parse(
          localStorage.getItem("aerodart_match_history") || "[]"
        );

        userMatches = localHistory.filter((m: any) => {
          // Bedingung 1: Match ist direkt der User-ID zugeordnet
          if (m.userId && m.userId === uid) return true;

          // Bedingung 2: Der aktuelle Spielername steht in der Spielerliste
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
    // LocalStorage aufräumen
    const localHistory = JSON.parse(
      localStorage.getItem("aerodart_match_history") || "[]"
    );
    const updatedLocal = localHistory.filter((m: any) => m.matchId !== matchId);
    localStorage.setItem("aerodart_match_history", JSON.stringify(updatedLocal));

    // Supabase DB aufräumen (falls vorhanden)
    await supabase.from("matches").delete().eq("match_id", matchId);

    // State aktualisieren
    setMatches((prev) => prev.filter((m) => m.matchId !== matchId && m.id !== matchId));
  };

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 font-sans pb-10 relative overflow-hidden">
      <Sidebar />

      <main className="max-w-5xl mx-auto px-6 py-10 relative z-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white tracking-wide">
              Deine Matches & Historie
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Nur Spiele, die mit deinem Account ("{currentUsername || "Lade..."}") absolviert wurden.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 font-mono text-cyan-400 animate-pulse">
            Lade deine Matches...
          </div>
        ) : matches.length === 0 ? (
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-10 text-center space-y-3">
            <span className="text-4xl">🎯</span>
            <h3 className="text-lg font-bold text-white">Noch keine eigenen Matches</h3>
            <p className="text-xs text-slate-400">
              Starte ein neues Spiel, um deine Statistiken hier einzusehen.
            </p>
            <button
              onClick={() => router.push("/dashboard/new-game")}
              className="mt-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase rounded-xl transition-all"
            >
              Neues Spiel starten
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {matches.map((match) => {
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

              return (
                <div
                  key={mId}
                  className="bg-slate-950/70 border border-white/10 hover:border-cyan-500/30 rounded-2xl p-5 flex items-center justify-between transition-all group backdrop-blur-xl"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-2.5 py-0.5 rounded-full font-bold">
                        {mode} • {match.status === "completed" ? "BEENDET" : "LÄUFT"}
                      </span>
                      <span className="bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full font-bold">
                        STATS COUNTED
                      </span>
                      <span className="text-slate-400">{dateStr}</span>
                    </div>

                    <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {playersText}
                    </h3>

                    {match.winner && (
                      <p className="text-xs text-amber-400 font-mono">
                        Gewinner: <strong className="text-white">{match.winner}</strong>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleDeleteMatch(mId)}
                      className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      🗑️ Löschen
                    </button>
                    <button
                      onClick={() => router.push(`/dashboard/matches/${mId}`)}
                      className="px-4 py-2 bg-slate-900 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/40 text-cyan-300 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer"
                    >
                      Details ➔
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}