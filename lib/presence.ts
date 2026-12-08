/* ------------------------------------------------------------------ */
/*  PRÄSENZ / STATUS - AERODART                                        */
/*  - Der gewählte Status liegt in profiles.status                     */
/*  - profiles.last_seen wird per Heartbeat aktualisiert               */
/*  - Ist last_seen zu alt, gilt der Spieler automatisch als Offline   */
/* ------------------------------------------------------------------ */

import { supabase } from "@/lib/supabase";

/** Alle 45 s meldet sich ein aktiver Client. */
export const HEARTBEAT_MS = 45_000;
/** Nach 150 s ohne Lebenszeichen gilt ein Spieler als Offline. */
export const STALE_MS = 150_000;
/** Einladungen verfallen nach 2 Stunden. */
export const INVITE_TTL_MS = 2 * 60 * 60 * 1000;

export type PresenceStatus = "online" | "away" | "dnd" | "offline";

export const PRESENCE_META: Record<
  PresenceStatus,
  { label: string; dot: string; text: string; ring: string }
> = {
  online: { label: "Online", dot: "bg-emerald-400", text: "text-emerald-300", ring: "ring-emerald-300/25" },
  away: { label: "Abwesend", dot: "bg-amber-400", text: "text-amber-300", ring: "ring-amber-300/25" },
  dnd: { label: "Nicht stören", dot: "bg-rose-400", text: "text-rose-300", ring: "ring-rose-300/25" },
  offline: { label: "Offline", dot: "bg-slate-500", text: "text-slate-400", ring: "ring-white/10" },
};

/**
 * Anzeige-Status eines Spielers (so sehen ihn Freunde):
 * - "Unsichtbar" wird als Offline gezeigt
 * - veraltetes last_seen = Offline
 */
export function getPresence(profile: any): PresenceStatus {
  if (!profile) return "offline";
  const status: string = profile.status || "online";
  if (status === "invisible" || status === "offline") return "offline";

  const seen = profile.last_seen ? new Date(profile.last_seen).getTime() : 0;
  if (!seen || Date.now() - seen > STALE_MS) return "offline";

  if (status === "away") return "away";
  if (status === "dnd") return "dnd";
  return "online";
}

/** Einladen darf man nur Spieler, die Online oder Abwesend sind. */
export function canInvite(presence: PresenceStatus): boolean {
  return presence === "online" || presence === "away";
}

export async function sendHeartbeat(userId: string) {
  await supabase
    .from("profiles")
    .update({ last_seen: new Date().toISOString() })
    .eq("id", userId);
}

/** Beim Schließen des Tabs sofort Offline setzen (best effort). */
export function markOfflineOnClose(userId: string, accessToken: string) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    void fetch(`${url}/rest/v1/profiles?id=eq.${userId}`, {
      method: "PATCH",
      keepalive: true,
      headers: {
        apikey: key,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ last_seen: new Date(0).toISOString() }),
    });
  } catch {
    /* ignorieren */
  }
}
