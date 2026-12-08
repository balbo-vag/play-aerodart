"use client";

/* ------------------------------------------------------------------ */
/*  USER PREFS - AERODART                                              */
/*  Zentrale Einstellungen (Sound, Effekte, Match-Voreinstellungen).   */
/*  Quelle: user_settings.settings_data, Cache: localStorage           */
/* ------------------------------------------------------------------ */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type CheckoutMode = "Straight Out" | "Double Out" | "Master Out";
export type LegMode = "First to" | "Individuelle Legs";
export type BotSpeed = "fast" | "normal" | "slow";

export interface UserPrefs {
  // Sound & Effekte
  soundEnabled: boolean;
  celebrationEffects: boolean;
  volume: number; // 0 - 100

  // Match-Voreinstellungen
  defaultStartScore: number;
  defaultCheckout: CheckoutMode;
  defaultLegMode: LegMode;
  defaultTargetLegs: number;
  defaultCricketVariant: "standard" | "cutthroat";
  defaultBotAvg: number;
  defaultAddBot: boolean;
  botSpeed: BotSpeed;
  defaultInputMode: "darts" | "total";
  showCheckoutHints: boolean;
  aeroFlyDefault: boolean;
}

export const DEFAULT_PREFS: UserPrefs = {
  soundEnabled: true,
  celebrationEffects: true,
  volume: 70,

  defaultStartScore: 501,
  defaultCheckout: "Double Out",
  defaultLegMode: "First to",
  defaultTargetLegs: 3,
  defaultCricketVariant: "standard",
  defaultBotAvg: 60,
  defaultAddBot: false,
  botSpeed: "normal",
  defaultInputMode: "darts",
  showCheckoutHints: true,
  aeroFlyDefault: true,
};

const CACHE_KEY = "aerodart_prefs";

/** Rohdaten (settings_data) mit Standardwerten zusammenführen. */
export function mergePrefs(raw: any): UserPrefs {
  const r = raw && typeof raw === "object" ? raw : {};
  const pick = <K extends keyof UserPrefs>(key: K): UserPrefs[K] =>
    r[key] !== undefined && r[key] !== null ? r[key] : DEFAULT_PREFS[key];

  return {
    soundEnabled: pick("soundEnabled"),
    celebrationEffects: pick("celebrationEffects"),
    volume: Math.min(100, Math.max(0, Number(pick("volume")))),

    defaultStartScore: Number(pick("defaultStartScore")),
    defaultCheckout: pick("defaultCheckout"),
    defaultLegMode: pick("defaultLegMode"),
    defaultTargetLegs: Number(pick("defaultTargetLegs")),
    defaultCricketVariant: pick("defaultCricketVariant"),
    defaultBotAvg: Number(pick("defaultBotAvg")),
    defaultAddBot: pick("defaultAddBot"),
    botSpeed: pick("botSpeed"),
    defaultInputMode: pick("defaultInputMode"),
    showCheckoutHints: pick("showCheckoutHints"),
    aeroFlyDefault: pick("aeroFlyDefault"),
  };
}

export function readCachedPrefs(): UserPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    return raw ? mergePrefs(JSON.parse(raw)) : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writeCachedPrefs(prefs: UserPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(prefs));
  } catch {
    /* Speicher nicht verfügbar - ignorieren */
  }
}

/** Einstellungen eines Users aus Supabase laden (und im Cache ablegen). */
export async function fetchUserPrefs(userId: string): Promise<UserPrefs> {
  const { data } = await supabase
    .from("user_settings")
    .select("settings_data")
    .eq("user_id", userId)
    .maybeSingle();

  const prefs = mergePrefs(data?.settings_data);
  writeCachedPrefs(prefs);
  return prefs;
}

/** Wartezeit für Bots je nach eingestelltem Tempo. */
export function botDelayMs(baseMs: number, speed: BotSpeed): number {
  if (speed === "fast") return Math.round(baseMs * 0.5);
  if (speed === "slow") return Math.round(baseMs * 1.8);
  return baseMs;
}

/**
 * Hook: liefert sofort die gecachten Einstellungen und aktualisiert
 * sie danach aus Supabase. `ready` ist true, sobald die Serverwerte da sind.
 */
export function useUserPrefs() {
  const [prefs, setPrefs] = useState<UserPrefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPrefs(readCachedPrefs());

    (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          const fresh = await fetchUserPrefs(session.user.id);
          if (!cancelled) setPrefs(fresh);
        }
      } catch {
        /* Cache-Werte bleiben aktiv */
      } finally {
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { prefs, ready };
}
