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
  average: number;
  checkoutChances: number;
  checkoutHits: number;
  checkoutRate: number | null; // in Prozent, null = noch keine Checkout-Chance
}

export function emptyStats(): PlayerStats {
  return {
    matches: 0,
    totalDarts: 0,
    totalPoints: 0,
    s180: 0,
    s140: 0,
    s100: 0,
    s60: 0,
    average: 0,
    checkoutChances: 0,
    checkoutHits: 0,
    checkoutRate: null,
  };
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
 * Ohne username werden alle Spieler zusammengezählt.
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
        out.checkoutChances += (m.checkoutChances && m.checkoutChances[p]) || 0;
        out.checkoutHits += (m.checkoutHits && m.checkoutHits[p]) || 0;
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
  out.checkoutRate =
    out.checkoutChances > 0 ? (out.checkoutHits / out.checkoutChances) * 100 : null;
  return out;
}

/**
 * Schreibt die berechneten Werte in die Tabelle "profiles" (Career),
 * damit Freunde sie im UserProfileModal sehen.
 * Gibt true zurück, wenn mindestens ein Feld gespeichert werden konnte.
 */
export async function syncProfileStats(userId: string, username?: string | null): Promise<boolean> {
  try {
    const stats = computePlayerStats(readMatchHistory(), username);
    if (stats.matches === 0) return false;

    const payload: Record<string, number> = {
      average: Number(stats.average.toFixed(2)),
      scores_180s: stats.s180,
      scores_140plus: stats.s140,
      scores_100plus: stats.s100,
    };
    if (stats.checkoutRate !== null) {
      payload.checkout_rate = Number(stats.checkoutRate.toFixed(1));
    }

    const { error } = await supabase.from("profiles").update(payload).eq("id", userId);
    if (!error) return true;

    console.error("Profil-Statistiken konnten nicht gespeichert werden:", error);

    // Einzelne Felder retten, falls eine Spalte in der Tabelle fehlt
    let saved = false;
    for (const [key, value] of Object.entries(payload)) {
      const res = await supabase.from("profiles").update({ [key]: value }).eq("id", userId);
      if (res.error) console.error(`Profil-Feld "${key}" fehlgeschlagen:`, res.error);
      else saved = true;
    }
    return saved;
  } catch (err) {
    console.error("Profil-Statistiken konnten nicht gespeichert werden:", err);
    return false;
  }
}
