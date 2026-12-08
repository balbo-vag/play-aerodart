/* ------------------------------------------------------------------ */
/*  SPIELER-DETAILS - AERODART                                         */
/*  Rang-Stufen (wie auf der Ranking-Seite) und Detail-Statistiken     */
/*  für das Profil-Fenster.                                            */
/* ------------------------------------------------------------------ */

import { supabase } from "@/lib/supabase";

export const TIERS = [
  { name: "Newcomer", min: 0, max: 1000, rgb: "200,201,230", icon: "☘️" },
  { name: "Recruit", min: 1001, max: 1200, rgb: "203,213,225", icon: "🥈" },
  { name: "Gold", min: 1201, max: 1700, rgb: "251,191,36", icon: "✨" },
  { name: "Platin", min: 1701, max: 2300, rgb: "94,234,212", icon: "💎" },
  { name: "Diamant", min: 2301, max: 3500, rgb: "103,232,249", icon: "👑" },
  { name: "Grinder", min: 3501, max: 7500, rgb: "103,232,249", icon: "🎯" },
  { name: "Professional", min: 7501, max: 99999, rgb: "103,232,249", icon: "🏅" },
];

export function getTierInfo(elo: number) {
  const idx = TIERS.findIndex((t) => elo >= t.min && elo <= t.max);
  const tier = TIERS[idx >= 0 ? idx : 0];
  const next = idx >= 0 && idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
  const progress = next ? Math.min(100, Math.max(0, ((elo - tier.min) / (next.min - tier.min)) * 100)) : 100;
  return { tier, next, progress, missing: next ? Math.max(0, next.min - elo) : 0 };
}

export interface RecentMatch {
  id: string;
  date: string;
  mode: string;
  won: boolean;
  label: string;
}

export interface PlayerDetails {
  profile: any | null;
  matchesTotal: number;
  wins: number;
  losses: number;
  playSeconds: number;
  recent: RecentMatch[];
}

const MAX_MATCH_SECONDS = 4 * 60 * 60; // Ausreißer (offen gelassene Matches) ignorieren

export function formatPlayTime(seconds: number): string {
  if (!seconds || seconds < 60) return "unter 1 Min";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h} Std ${m} Min` : `${m} Min`;
}

function modeLabel(m: any): string {
  const mode = String(m?.mode || m?.gameType || "x01").toLowerCase();
  if (mode.includes("cricket")) return "Cricket";
  if (mode.includes("bob")) return "Bob's 27";
  return m?.startScore ? `X01 (${m.startScore})` : "X01";
}

export async function fetchPlayerDetails(userId: string): Promise<PlayerDetails> {
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  const username: string = profile?.username || "";

  const { data: rows } = await supabase
    .from("matches")
    .select("id, match_data, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(500);

  let wins = 0;
  let completed = 0;
  let playSeconds = 0;
  const recent: RecentMatch[] = [];

  (rows || []).forEach((row: any) => {
    const m = typeof row.match_data === "object" && row.match_data ? row.match_data : {};
    const isDone = m.status === "completed" || Boolean(m.winner);
    if (!isDone) return;
    completed++;
    const won = Boolean(username) && m.winner === username;
    if (won) wins++;

    const start = new Date(m.createdAt || row.created_at).getTime();
    const end = m.completedAt ? new Date(m.completedAt).getTime() : 0;
    const sec = end && start ? (end - start) / 1000 : 0;
    if (sec > 0 && sec < MAX_MATCH_SECONDS) playSeconds += sec;

    if (recent.length < 5) {
      recent.push({
        id: row.id,
        date: row.created_at,
        mode: modeLabel(m),
        won,
        label: m.winner ? `Sieger: ${m.winner}` : "Beendet",
      });
    }
  });

  const total = Math.max(completed, Number(profile?.total_matches) || 0);
  return { profile, matchesTotal: total, wins, losses: Math.max(0, completed - wins), playSeconds, recent };
}
