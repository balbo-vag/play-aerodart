// Typen für die Match-Speicherung
export interface StoredMatch {
  id: string;
  date: string;
  player1: string;
  player2: string;
  score1: number;
  score2: number;
  winner: string;
  average1?: number;
  average2?: number;
  checkoutRate1?: number;
  checkoutRate2?: number;
}

const MATCH_STORAGE_KEY = "aerodart_saved_matches";

/**
 * Speichert ein neues Match im localStorage
 */
export function saveMatch(match: Omit<StoredMatch, "id" | "date">): StoredMatch {
  const matches = getStoredMatches();
  const newMatch: StoredMatch = {
    ...match,
    id: Math.random().toString(36).substring(2, 9),
    date: new Date().toISOString(),
  };

  matches.unshift(newMatch); // Neueste Spiele nach oben
  try {
    localStorage.setItem(MATCH_STORAGE_KEY, JSON.stringify(matches));
  } catch (e) {
    console.error("Fehler beim Speichern des Matches:", e);
  }

  return newMatch;
}

/**
 * Lädt alle gespeicherten Matches aus dem localStorage
 */
export function getStoredMatches(): StoredMatch[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(MATCH_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Fehler beim Laden der gespeicherten Matches:", e);
    return [];
  }
}

/**
 * Löscht ein spezifisches Match anhand seiner ID
 */
export function deleteStoredMatch(id: string): StoredMatch[] {
  const matches = getStoredMatches();
  const filtered = matches.filter((m) => m.id !== id);
  try {
    localStorage.setItem(MATCH_STORAGE_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error("Fehler beim Löschen des Matches:", e);
  }
  return filtered;
}

/**
 * Löscht alle gespeicherten Matches
 */
export function clearStoredMatches(): void {
  try {
    localStorage.removeItem(MATCH_STORAGE_KEY);
  } catch (e) {
    console.error("Fehler beim Leeren des Speichers:", e);
  }
}

/**
 * Synchronisations-Funktion für Supabase (wird von Stats & ProfileModal erwartet)
 */
export async function hydrateHistoryFromSupabase(userId?: string): Promise<void> {
  if (!userId) return;
  try {
    // Optionaler Platzhalter zur Vermeidung von Build-Fehlern
  } catch (e) {
    console.error("Fehler beim Hydratisieren der Match-Historie:", e);
  }
}