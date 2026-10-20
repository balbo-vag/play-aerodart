import { supabase } from "@/lib/supabase";

/**
 * Zentrale Statistik-Logik (Speicherort: lib/stats.ts)
 *
 * Quelle: die gespielten Matches in localStorage ("aerodart_match_history").
 * Die X01-Seite speichert dort pro beendetem Match:
 *   totalDartsMatch, totalPointsMatch, statsHigh, checkoutChances, checkoutHits
 *
 * Checkout-Quote = erfolgreiche Checkouts / Aufnahmen, die mit einem
 * checkbaren Restwert (<= 170) begonnen haben.
 */

export const MATCH_HISTORY_KEY = "aerodart_match_history";
export const STATS_UNLOCK_MATCHES = 10;

export interface PlayerStats {
  matches: number;
  totalDarts: number;
  totalPoints: number;
  s180: number;
  s140: number;
  s100: number;
  s60: number;
  checkoutRate: number | null;
  average: number;
  totalLegsPlayed: number;
}

/**
 * Liest die Match-Historie aus dem localStorage aus.
 */
export function readMatchHistory(): any[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("aerodart_match_history");
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Fehler beim Lesen der Match-Historie:", err);
    return []
  }
}

/**
 * Berechnet die Spielerstatistiken aus der Historie (filtert nur beendete Matches).
 */
export function computePlayerStats(history: any[], playerName: string): PlayerStats {
  let matches = 0;
  let totalDarts = 0;
  let totalPoints = 0;
  let s180 = 0;
  let s140 = 0;
  let s100 = 0;
  let s60 = 0;
  let totalLegsPlayed = 0;
  let totalCheckoutsAttempted = 0;
  let totalCheckoutsSuccess = 0;

  history.forEach((m) => {
    // Nur gewertete, beendete Matches und wenn der Spieler teilgenommen hat
    if (m.status === "completed" && m.players?.includes(playerName)) {
      matches++;
      
      const legsInMatch = m.totalLegsPlayed || m.targetLegs || 1;
      totalLegsPlayed += Number(legsInMatch);

      const darts = m.totalDartsMatch?.[playerName] || 0;
      const points = m.totalPointsMatch?.[playerName] || 0;
      totalDarts += darts;
      totalPoints += points;

      const stats = m.statsHigh?.[playerName];
      if (stats) {
        s180 += stats.s180 || 0;
        s140 += stats.s140 || 0;
        s100 += stats.s100 || 0;
        s60 += stats.s60 || 0;
      }
    }
  });

  const average = totalDarts > 0 ? (totalPoints / totalDarts) * 3 : 0;
  const checkoutRate = totalCheckoutsAttempted > 0 ? (totalCheckoutsSuccess / totalCheckoutsAttempted) * 100 : null;

  return {
    matches,
    totalDarts,
    totalPoints,
    s180,
    s140,
    s100,
    s60,
    checkoutRate,
    average,
    totalLegsPlayed,
  };
}

/**
 * Synchronisiert die berechneten Statistiken mit der Supabase-Profil-Tabelle.
 */
export async function syncProfileStats(userId: string, username: string): Promise<boolean> {
  try {
    const history = readMatchHistory();
    const stats = computePlayerStats(history, username);

    if (stats.matches === 0) return false;

    const { error } = await supabase
      .from("profiles")
      .update({
        average: parseFloat(stats.average.toFixed(2)),
        scores_180s: stats.s180,
        scores_140plus: stats.s140,
        scores_100plus: stats.s100,
        scores_60plus: stats.s60,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (error) {
      console.error("Fehler beim Synchronisieren der Profil-Stats:", error);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Unerwarteter Fehler beim Sync:", err);
    return false;
  }
}