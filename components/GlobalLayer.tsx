"use client";

/* ------------------------------------------------------------------ */
/*  GLOBAL LAYER - AERODART                                            */
/*  Läuft auf allen /dashboard-Seiten (auch während eines Spiels):     */
/*   1. Heartbeat -> user_presence   (Basis für Auto-Offline)       */
/*   2. Spieleinladungen als Popup, die man still ignorieren und       */
/*      später über die Einladungs-Ablage annehmen kann                */
/* ------------------------------------------------------------------ */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { HEARTBEAT_MS, INVITE_TTL_MS, markOfflineOnClose, sendHeartbeat } from "@/lib/presence";
import { playSound } from "@/lib/sound";

interface Invite {
  id: string;
  sender_id: string;
  receiver_id: string;
  game_mode: string;
  config: any;
  status: string;
  created_at: string;
  senderName?: string;
}

interface Notice {
  id: string;
  text: string;
  tone: "ok" | "warn";
  toLobby?: boolean;
  matchId?: string;
}

const TOAST_VISIBLE_MS = 15_000;

function describeInvite(inv: Invite): string {
  const c = inv.config || {};
  const parts: string[] = [];
  parts.push(inv.game_mode === "x01" ? "X01" : inv.game_mode.toUpperCase());
  if (c.startScore) parts.push(String(c.startScore));
  if (c.checkout) parts.push(String(c.checkout));
  if (c.legMode === "Individuelle Legs") parts.push("Individuelle Legs");
  else if (c.targetLegs) parts.push(`First to ${c.targetLegs}`);
  return parts.join(" • ");
}

function isExpired(inv: Invite): boolean {
  return Date.now() - new Date(inv.created_at).getTime() > INVITE_TTL_MS;
}

export default function GlobalLayer() {
  const router = useRouter();
  const pathname = usePathname() || "";

  const [userId, setUserId] = useState<string | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [toastIds, setToastIds] = useState<string[]>([]);
  const [trayOpen, setTrayOpen] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);

  const tokenRef = useRef<string>("");
  const ownStatusRef = useRef<string>("online");
  const knownIdsRef = useRef<Set<string>>(new Set());

  // Während eines laufenden Spiels keine Popups einblenden
  const inGame = /^\/dashboard\/(new-game\/[^/]+|play-online)\/[^/]+/.test(pathname);
  const inGameRef = useRef(inGame);
  useEffect(() => {
    inGameRef.current = inGame;
  }, [inGame]);

  const pushNotice = useCallback((n: Omit<Notice, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setNotices((prev) => [...prev, { ...n, id }]);
    setTimeout(() => setNotices((prev) => prev.filter((x) => x.id !== id)), 8000);
  }, []);

  const loadNames = useCallback(async (ids: string[]) => {
    const unique = Array.from(new Set(ids));
    if (unique.length === 0) return new Map<string, string>();
    const { data } = await supabase.from("profiles").select("id, username").in("id", unique);
    return new Map<string, string>((data || []).map((p: any) => [p.id, p.username || "Spieler"]));
  }, []);

  const hideToast = useCallback((id: string) => {
    setToastIds((prev) => prev.filter((x) => x !== id));
  }, []);

  const addInvite = useCallback(
    async (row: Invite, announce: boolean) => {
      if (row.status !== "pending" || isExpired(row)) return;
      if (knownIdsRef.current.has(row.id)) return;
      knownIdsRef.current.add(row.id);

      const names = await loadNames([row.sender_id]);
      const withName = { ...row, senderName: names.get(row.sender_id) || "Ein Freund" };
      setInvites((prev) => [withName, ...prev]);

      if (!announce) return;

      // Eigenen Status prüfen: bei "Nicht stören" bleibt es still (nur Ablage)
      const { data: me } = await supabase
        .from("user_presence")
        .select("status")
        .eq("user_id", row.receiver_id)
        .maybeSingle();
      ownStatusRef.current = me?.status || "online";

      if (ownStatusRef.current === "dnd") return;
      playSound("invite");
      if (inGameRef.current) return;

      setToastIds((prev) => [row.id, ...prev]);
      setTimeout(() => hideToast(row.id), TOAST_VISIBLE_MS);
    },
    [hideToast, loadNames]
  );

  // 1) Heartbeat + 2) Einladungen
  useEffect(() => {
    let cancelled = false;
    let heartbeat: ReturnType<typeof setInterval> | null = null;
    let expiry: ReturnType<typeof setInterval> | null = null;
    let inviteChannel: ReturnType<typeof supabase.channel> | null = null;
    let replyChannel: ReturnType<typeof supabase.channel> | null = null;
    let uidLocal: string | null = null;
    let authSub: { unsubscribe: () => void } | null = null;

    const beat = () => {
      if (uidLocal) void sendHeartbeat(uidLocal);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") beat();
    };
    const onPageHide = () => {
      if (uidLocal && tokenRef.current) markOfflineOnClose(uidLocal, tokenRef.current);
    };
    const onPageShow = () => beat();

    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled || !session?.user) return;

      const uid = session.user.id;
      uidLocal = uid;
      tokenRef.current = session.access_token;
      setUserId(uid);

      beat();
      heartbeat = setInterval(beat, HEARTBEAT_MS);
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("pagehide", onPageHide);
      window.addEventListener("pageshow", onPageShow);

      const { data: authListener } = supabase.auth.onAuthStateChange((_e, s) => {
        if (s?.access_token) tokenRef.current = s.access_token;
      });
      authSub = authListener.subscription;

      // Bereits offene Einladungen laden (still, ohne Popup)
      const since = new Date(Date.now() - INVITE_TTL_MS).toISOString();
      const { data: open } = await supabase
        .from("game_invites")
        .select("*")
        .eq("receiver_id", uid)
        .eq("status", "pending")
        .gte("created_at", since)
        .order("created_at", { ascending: false });
      if (!cancelled && open) {
        for (const row of open as Invite[]) await addInvite(row, false);
      }

      // Neue Einladungen live empfangen
      inviteChannel = supabase
        .channel(`invites-in-${uid}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "game_invites", filter: `receiver_id=eq.${uid}` },
          (payload) => void addInvite(payload.new as Invite, true)
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "game_invites", filter: `receiver_id=eq.${uid}` },
          (payload) => {
            const row = payload.new as Invite;
            if (row.status !== "pending") {
              setInvites((prev) => prev.filter((i) => i.id !== row.id));
              setToastIds((prev) => prev.filter((x) => x !== row.id));
            }
          }
        )
        .subscribe();

      // Antworten auf eigene Einladungen
      replyChannel = supabase
        .channel(`invites-out-${uid}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "game_invites", filter: `sender_id=eq.${uid}` },
          async (payload) => {
            const row = payload.new as Invite;
            if (row.status !== "accepted" && row.status !== "declined") return;
            if (inGameRef.current) return;
            const names = await loadNames([row.receiver_id]);
            const name = names.get(row.receiver_id) || "Dein Freund";
            if (row.status === "accepted") {
              playSound("invite");
              const mid = row.config?.match_id as string | undefined;
              pushNotice({ text: `${name} hat deine Einladung angenommen!`, tone: "ok", toLobby: !mid, matchId: mid });
            } else {
              pushNotice({ text: `${name} hat deine Einladung abgelehnt.`, tone: "warn" });
            }
          }
        )
        .subscribe();

      // Abgelaufene Einladungen aus der Ablage entfernen
      expiry = setInterval(() => {
        setInvites((prev) => prev.filter((i) => !isExpired(i)));
      }, 60_000);
    })();

    return () => {
      cancelled = true;
      if (heartbeat) clearInterval(heartbeat);
      if (expiry) clearInterval(expiry);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      if (inviteChannel) supabase.removeChannel(inviteChannel);
      if (replyChannel) supabase.removeChannel(replyChannel);
      if (authSub) authSub.unsubscribe();
    };
  }, [addInvite, loadNames, pushNotice]);

  const respond = async (inv: Invite, status: "accepted" | "declined") => {
    if (!userId) return;
    if (status === "accepted") {
      // Legt das Online-Match an und markiert die Einladung als angenommen
      const { data, error } = await supabase.rpc("accept_game_invite", { p_invite_id: inv.id });
      setInvites((prev) => prev.filter((i) => i.id !== inv.id));
      setToastIds((prev) => prev.filter((x) => x !== inv.id));
      if (error || !data?.match_id) {
        pushNotice({ text: data?.error || "Einladung konnte nicht angenommen werden.", tone: "warn" });
        return;
      }
      setTrayOpen(false);
      router.push(`/dashboard/play-online/${data.match_id}`);
      return;
    }

    await supabase
      .from("game_invites")
      .update({ status, responded_at: new Date().toISOString() })
      .eq("id", inv.id)
      .eq("receiver_id", userId);

    setInvites((prev) => prev.filter((i) => i.id !== inv.id));
    setToastIds((prev) => prev.filter((x) => x !== inv.id));
  };

  if (!userId || inGame) return null;

  const toastInvites = invites.filter((i) => toastIds.includes(i.id)).slice(0, 3);

  return (
    <div className="pointer-events-none fixed bottom-24 right-3 z-[60] flex w-[min(22rem,calc(100vw-1.5rem))] flex-col items-end gap-2 lg:bottom-5 lg:right-20">
      {/* Hinweise (Antworten auf eigene Einladungen) */}
      <AnimatePresence>
        {notices.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            role="status"
            className={`pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl border bg-[#0a0e1a]/90 px-4 py-3 text-sm backdrop-blur-2xl ${
              n.tone === "ok" ? "border-emerald-300/30 text-emerald-100" : "border-white/10 text-slate-200"
            }`}
          >
            <span>{n.text}</span>
            {n.matchId && (
              <button
                type="button"
                onClick={() => router.push(`/dashboard/play-online/${n.matchId}`)}
                className="shrink-0 cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                Zum Spiel
              </button>
            )}
            {n.toLobby && (
              <button
                type="button"
                onClick={() => router.push("/dashboard/play-online")}
                className="shrink-0 cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                Zur Lobby
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Einladungs-Popups */}
      <AnimatePresence>
        {toastInvites.map((inv) => (
          <motion.div
            key={inv.id}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            role="status"
            aria-live="polite"
            className="pointer-events-auto w-full rounded-3xl border border-white/[0.1] bg-[#0a0e1a]/95 p-4 shadow-2xl shadow-black/60 backdrop-blur-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-300 to-indigo-500 text-sm font-semibold uppercase text-slate-950">
                {(inv.senderName || "?").slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white">
                  {inv.senderName} lädt dich zu einem Spiel ein 🎯
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-400">{describeInvite(inv)}</p>
              </div>
              <button
                type="button"
                onClick={() => hideToast(inv.id)}
                aria-label="Ignorieren (bleibt in der Ablage)"
                title="Ignorieren – bleibt in der Ablage"
                className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full text-slate-500 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                ✕
              </button>
            </div>
            <div className="mt-3.5 flex gap-2">
              <button
                type="button"
                onClick={() => respond(inv, "accepted")}
                className="flex-1 cursor-pointer rounded-full bg-white py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                Annehmen
              </button>
              <button
                type="button"
                onClick={() => respond(inv, "declined")}
                className="cursor-pointer rounded-full bg-rose-400/10 px-4 py-2 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/70"
              >
                Ablehnen
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Ablage mit allen offenen Einladungen */}
      <AnimatePresence>
        {trayOpen && invites.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            role="dialog"
            aria-label="Offene Einladungen"
            className="pointer-events-auto max-h-[60vh] w-full overflow-y-auto rounded-3xl border border-white/[0.1] bg-[#0a0e1a]/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-2xl"
          >
            <p className="px-2 pb-2 pt-1 text-xs font-medium text-slate-500">Offene Einladungen</p>
            <ul className="space-y-2">
              {invites.map((inv) => (
                <li key={inv.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
                  <p className="text-sm font-semibold text-white">{inv.senderName}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{describeInvite(inv)}</p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => respond(inv, "accepted")}
                      className="flex-1 cursor-pointer rounded-full bg-white py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
                    >
                      Annehmen
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(inv, "declined")}
                      className="cursor-pointer rounded-full bg-rose-400/10 px-3.5 py-1.5 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/70"
                    >
                      Ablehnen
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {invites.length > 0 && (
        <button
          type="button"
          onClick={() => setTrayOpen((v) => !v)}
          aria-expanded={trayOpen}
          className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#0a0e1a]/90 px-4 py-2.5 text-xs font-semibold text-white shadow-xl shadow-black/50 backdrop-blur-2xl transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
        >
          <span>🎯</span>
          {invites.length} {invites.length === 1 ? "Einladung" : "Einladungen"}
          <span className="h-2 w-2 rounded-full bg-cyan-300" />
        </button>
      )}
    </div>
  );
}
