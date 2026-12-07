"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

const QUICK_SCORES = [26, 41, 45, 60, 81, 85, 100, 140, 180];

export default function OnlineMatchPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);
  const [match, setMatch] = useState<any>(null);
  const [scoreInput, setScoreInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.push("/login");
        return;
      }

      setUserId(session.user.id);

      const { data } = await supabase
        .from("online_matches")
        .select("*")
        .eq("id", matchId)
        .single();

      if (data) setMatch(data);
      setLoading(false);
    }

    init();

    const channel = supabase
      .channel(`live-match-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "online_matches",
          filter: `id=eq.${matchId}`,
        },
        (payload) => {
          setMatch(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#02030a] font-mono text-xs uppercase tracking-[0.3em] text-slate-300">
        Lade Match...
      </div>
    );
  }

  if (!match) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#02030a] font-mono text-sm text-slate-300">
        <p>Match wurde nicht gefunden.</p>
        <Link href="/dashboard/play-online" className="rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-black text-slate-950">
          Zurück zur Online-Lobby
        </Link>
      </div>
    );
  }

  const isPlayer1 = userId === match.player1_id;
  const isMyTurn = match.status === "active" && match.current_turn === userId;

  const submitThrow = async (points: number) => {
    if (!isMyTurn || submitting || points < 0 || points > 180) return;
    setSubmitting(true);

    const currentScore = isPlayer1 ? match.player1_score : match.player2_score;
    const remaining = currentScore - points;
    const nextTurn = isPlayer1 ? match.player2_id : match.player1_id;

    let p1Score = match.player1_score;
    let p2Score = match.player2_score;
    let p1Legs = match.player1_legs;
    let p2Legs = match.player2_legs;
    let status = match.status;
    let winnerId = match.winner_id;
    let lastThrow = `${isPlayer1 ? match.player1_username : match.player2_username}: ${points}`;

    const isBust = remaining < 0 || (match.out_mode === "double" && remaining === 1);

    if (isBust) {
      lastThrow = `${isPlayer1 ? match.player1_username : match.player2_username}: BUST (${points})`;
    } else if (remaining === 0) {
      // Leg gewonnen
      if (isPlayer1) p1Legs += 1;
      else p2Legs += 1;

      if (p1Legs >= match.legs_to_win || p2Legs >= match.legs_to_win) {
        status = "finished";
        winnerId = userId;
        p1Score = isPlayer1 ? 0 : p1Score;
        p2Score = isPlayer1 ? p2Score : 0;
        lastThrow = `🎯 CHECKOUT! ${isPlayer1 ? match.player1_username : match.player2_username} gewinnt!`;
      } else {
        // Neues Leg starten
        p1Score = match.start_score;
        p2Score = match.start_score;
        lastThrow = `🎯 Leg gewonnen von ${isPlayer1 ? match.player1_username : match.player2_username}!`;
      }
    } else {
      if (isPlayer1) p1Score = remaining;
      else p2Score = remaining;
    }

    await supabase
      .from("online_matches")
      .update({
        player1_score: p1Score,
        player2_score: p2Score,
        player1_legs: p1Legs,
        player2_legs: p2Legs,
        current_turn: nextTurn,
        status,
        winner_id: winnerId,
        last_throw: lastThrow,
      })
      .eq("id", match.id);

    setScoreInput("");
    setSubmitting(false);
  };

  return (
    <div className="relative min-h-screen bg-[#02030a] pb-16 font-sans text-slate-100 lg:pl-64">
      <Sidebar />

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div>
            <h1 className="font-mono text-xl font-black uppercase text-white">
              🎯 Online Match · {match.start_score}
            </h1>
            <p className="font-mono text-xs text-slate-400">
              First to {match.legs_to_win} Legs · {match.in_mode.toUpperCase()} IN / {match.out_mode.toUpperCase()} OUT
            </p>
          </div>
          <Link
            href="/dashboard/play-online"
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 font-mono text-xs text-slate-300 hover:text-white"
          >
            Verlassen
          </Link>
        </div>

        {/* SCOREBOARD */}
        <div className="grid grid-cols-2 gap-4">
          {/* Player 1 */}
          <div
            className={`rounded-3xl border p-6 text-center transition-all ${
              match.current_turn === match.player1_id && match.status === "active"
                ? "border-cyan-400 bg-cyan-500/10 shadow-[0_0_30px_rgba(34,211,238,0.2)]"
                : "border-white/10 bg-white/[0.03]"
            }`}
          >
            <div className="font-mono text-xs text-slate-400">{match.player1_elo} ELO</div>
            <div className="mt-1 text-lg font-black text-white">{match.player1_username}</div>
            <div className="my-4 font-mono text-5xl font-black tabular-nums text-cyan-300">
              {match.player1_score}
            </div>
            <div className="inline-block rounded-lg border border-white/10 bg-black/40 px-3 py-1 font-mono text-xs text-slate-300">
              Legs: <span className="font-bold text-white">{match.player1_legs}</span> / {match.legs_to_win}
            </div>
          </div>

          {/* Player 2 */}
          <div
            className={`rounded-3xl border p-6 text-center transition-all ${
              match.current_turn === match.player2_id && match.status === "active"
                ? "border-indigo-400 bg-indigo-500/10 shadow-[0_0_30px_rgba(129,140,248,0.2)]"
                : "border-white/10 bg-white/[0.03]"
            }`}
          >
            <div className="font-mono text-xs text-slate-400">{match.player2_elo} ELO</div>
            <div className="mt-1 text-lg font-black text-white">{match.player2_username}</div>
            <div className="my-4 font-mono text-5xl font-black tabular-nums text-indigo-300">
              {match.player2_score}
            </div>
            <div className="inline-block rounded-lg border border-white/10 bg-black/40 px-3 py-1 font-mono text-xs text-slate-300">
              Legs: <span className="font-bold text-white">{match.player2_legs}</span> / {match.legs_to_win}
            </div>
          </div>
        </div>

        {match.last_throw && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] py-2.5 text-center font-mono text-xs text-slate-300">
            Letzter Wurf: <span className="font-bold text-cyan-300">{match.last_throw}</span>
          </div>
        )}

        {/* EINGABE ODER ENDERGEBNIS */}
        {match.status === "finished" ? (
          <div className="rounded-3xl border border-emerald-400/40 bg-emerald-500/10 p-8 text-center space-y-4">
            <h2 className="font-mono text-2xl font-black text-emerald-300">
              🏆 {match.winner_id === userId ? "DU HAST GEWONNEN!" : "MATCH BEENDET"}
            </h2>
            <Link
              href="/dashboard/play-online"
              className="inline-block rounded-2xl bg-cyan-400 px-8 py-3 font-mono text-xs font-black uppercase text-slate-950"
            >
              Neues Online-Match suchen
            </Link>
          </div>
        ) : isMyTurn ? (
          <div className="rounded-3xl border border-white/10 bg-[#070b14] p-6 space-y-4">
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
              Du bist am Zug – Punkte eingeben (0–180)
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = parseInt(scoreInput, 10);
                if (!isNaN(val)) submitThrow(val);
              }}
              className="flex gap-3"
            >
              <input
                type="number"
                min={0}
                max={180}
                required
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                placeholder="z.B. 60"
                className="flex-1 rounded-2xl border border-white/15 bg-black/40 px-4 py-3.5 font-mono text-lg font-bold text-white focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer rounded-2xl bg-cyan-400 px-8 font-mono text-xs font-black uppercase text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
              >
                Wurf senden
              </button>
            </form>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
              {QUICK_SCORES.map((val) => (
                <button
                  key={val}
                  type="button"
                  disabled={submitting}
                  onClick={() => submitThrow(val)}
                  className="cursor-pointer rounded-xl border border-white/10 bg-white/5 py-2.5 font-mono text-xs font-bold text-slate-200 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-cyan-300"
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 text-center font-mono text-xs text-slate-400">
            ⏳ Warte auf den Wurf von{" "}
            <span className="font-bold text-white">
              {isPlayer1 ? match.player2_username : match.player1_username}
            </span>
            ...
          </div>
        )}
      </main>
    </div>
  );
}