import { supabase } from "@/lib/supabase";

/**
 * Zentrale Statistik-Logik (Speicherort: lib/stats.ts)
 *
 * Quelle: die gespielten Matches in localStorage ("aerodart_match_history").
 * Gewertet werden beendete X501-Matches, in denen das Spiel die Felder
 * totalDartsMatch / totalPointsMatch (und optional statsHigh) speichert.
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
  average: number;
}

export function emptyStats(): PlayerStats {
  return { matches: 0, totalDarts: 0, totalPoints: 0, s180: 0, s140: 0, s100: 0, s60: 0, average: 0 };
}

export function readMatchHistory(): any[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(MATCH_HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Berechnet die Statistiken eines Spielers aus der Match-Historie.
 * Ohne username werden (wie bisher) alle Spieler zusammengezählt.
 */
export function computePlayerStats(history: any[], username?: string | null): PlayerStats {
  const out = emptyStats();
  const wanted = username ? username.trim().toLowerCase() : null;

  history.forEach((m: any) => {
    if (m.status === "completed" && m.startScore === 501 && m.totalDartsMatch) {
      const names = Object.keys(m.totalDartsMatch).filter(
        (p) => !wanted || p.toLowerCase() === wanted
      );
      if (names.length === 0) return;

      out.matches++;
      names.forEach((p) => {
        out.totalDarts += m.totalDartsMatch[p] || 0;
        out.totalPoints += (m.totalPointsMatch && m.totalPointsMatch[p]) || 0;
        const hi = m.statsHigh && m.statsHigh[p];
        if (hi) {
          out.s180 += hi.s180 || 0;
          out.s140 += hi.s140 || 0;
          out.s100 += hi.s100 || 0;
          out.s60 += hi.s60 || 0;
        }
      });
    }
  });

  out.average = out.totalDarts > 0 ? (out.totalPoints / out.totalDarts) * 3 : 0;
  return out;
}

/**
 * Schreibt die berechneten Werte in die Tabelle "profiles", damit Freunde
 * sie im UserProfileModal sehen. Wird nur geschrieben, wenn mindestens ein
 * Match gewertet wurde. Gibt true zurück, wenn die Speicherung geklappt hat.
 *
 * Am Ende eines Matches (im Spiel-Screen) einfach aufrufen:
 *   await syncProfileStats(userId, username);
 */
export async function syncProfileStats(userId: string, username?: string | null): Promise<boolean> {
  try {
    const stats = computePlayerStats(readMatchHistory(), username);
    if (stats.matches === 0) return false;

    const { error } = await supabase
      .from("profiles")
      .update({
        average: Number(stats.average.toFixed(2)),
        scores_180s: stats.s180,
        scores_140plus: stats.s140,
        scores_100plus: stats.s100,
      })
      .eq("id", userId);

    if (error) {
      console.error("Profil-Statistiken konnten nicht gespeichert werden:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Profil-Statistiken konnten nicht gespeichert werden:", err);
    return false;
  }
}
