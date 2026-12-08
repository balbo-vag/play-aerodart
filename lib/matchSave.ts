/* ------------------------------------------------------------------ */
/*  MATCH SPEICHERN - AERODART                                         */
/*  Gleiche Ablage wie X01/Cricket: localStorage + Tabelle "matches".  */
/* ------------------------------------------------------------------ */

import { supabase } from "@/lib/supabase";

const KEY = "aerodart_match_history";

function readHistory(): any[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function readLocalMatch(matchId: string): any | null {
  if (typeof window === "undefined") return null;
  return readHistory().find((m: any) => m.matchId === matchId) || null;
}

export function writeLocalMatch(match: any) {
  try {
    const history = readHistory();
    const exists = history.some((m: any) => m.matchId === match.matchId);
    const next = exists ? history.map((m: any) => (m.matchId === match.matchId ? match : m)) : [...history, match];
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    console.error("LocalStorage Fehler:", e);
  }
}

export async function fetchRemoteMatch(matchId: string): Promise<any | null> {
  try {
    const { data } = await supabase.from("matches").select("match_data").eq("id", matchId).maybeSingle();
    return data?.match_data || null;
  } catch {
    return null;
  }
}

export async function pushRemoteMatch(match: any) {
  if (!match?.matchId) return;
  try {
    await supabase.from("matches").upsert(
      [
        {
          id: match.matchId,
          user_id: match.userId || null,
          match_data: match,
          created_at: match.createdAt || new Date().toISOString(),
        },
      ],
      { onConflict: "id" }
    );
  } catch (e) {
    console.error("Supabase Sync Fehler:", e);
  }
}
