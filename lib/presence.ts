/* ------------------------------------------------------------------ */
/*  PRÄSENZ / STATUS - AERODART                                        */
/*  - Status + last_seen liegen in user_presence (nur Freunde lesen)   */
/*  - last_seen wird per Heartbeat aktualisiert                        */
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
    .from("user_presence")
    .upsert({ user_id: userId, last_seen: new Date().toISOString() }, { onConflict: "user_id" });
}

/** Status + last_seen mehrerer Spieler (RLS liefert nur Freunde und dich selbst). */
export async function fetchPresenceMap(userIds: string[]) {
  const map = new Map<string, { status: string; last_seen: string }>();
  if (userIds.length === 0) return map;
  const { data } = await supabase
    .from("user_presence")
    .select("user_id, status, last_seen")
    .in("user_id", userIds);
  (data || []).forEach((r: any) => map.set(r.user_id, { status: r.status, last_seen: r.last_seen }));
  return map;
}

/** Beim Schließen des Tabs sofort Offline setzen (best effort). */
export function markOfflineOnClose(userId: string, accessToken: string) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    void fetch(`${url}/rest/v1/user_presence?on_conflict=user_id`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: key,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({ user_id: userId, last_seen: new Date(0).toISOString() }),
    });
  } catch {
    /* ignorieren */
  }
}
