"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";

// 🎯 UIDs der berechtigten Manager
const MANAGER_UIDS = ["8d61f8c0-5a0c-4558-bc89-4ce0af66aecd"];

interface Board {
  id: string;
  name: string;
  is_active: boolean;
  local_url?: string;
  created_at?: string;
}

function Backdrop() {
  return (
    <>
      <style>{`
        @keyframes bd-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes bd-shimmer { to { background-position: 200% center } }
        @keyframes bd-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        .bd-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(340px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.16), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .bd-card:hover::before { opacity: 1 }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "bd-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "bd-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />
    </>
  );
}

export default function BoardsPage() {
  const router = useRouter();
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkAuthAndFetchBoards() {
      setLoading(true);

      const {
        data: { session },
      } = await supabase.auth.getSession();
      const currentUser = session?.user;

      if (!currentUser) {
        setIsAuthorized(false);
        setLoading(false);
        return;
      }

      const hasAccess = MANAGER_UIDS.includes(currentUser.id);
      setIsAuthorized(hasAccess);

      if (!hasAccess) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("boards")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Fehler beim Laden der Boards:", error.message);
      } else {
        setBoards(data || []);
      }

      setLoading(false);
    }

    checkAuthAndFetchBoards();
  }, []);

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#02030a] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 animate-ping rounded-full bg-cyan-400/30" />
            <span className="absolute inset-2 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-300" />
          </div>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-300">Lade Boards...</span>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#02030a] p-6 text-center text-white">
        <Backdrop />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 rounded-[1.75rem] bg-gradient-to-br from-rose-500/50 via-white/[0.06] to-rose-500/20 p-px shadow-[0_0_60px_rgba(244,63,94,0.2)]"
        >
          <div className="flex flex-col items-center rounded-[1.7rem] bg-[#070b14]/95 px-8 py-10 backdrop-blur-2xl sm:px-12">
            <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-2xl text-rose-400 shadow-[0_0_35px_rgba(244,63,94,0.3)]">
              🚫
            </div>
            <h1 className="mb-2 text-2xl font-black tracking-tight text-rose-400">Zugriff verweigert</h1>
            <p className="mb-7 max-w-md text-sm leading-relaxed text-slate-400">
              Du besitzt keine Berechtigung, um auf die Board-Verwaltung zuzugreifen.
            </p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => router.push("/dashboard")}
              className="cursor-pointer rounded-2xl border border-white/10 bg-white/5 px-6 py-3 text-xs font-semibold text-white transition-all hover:border-cyan-400/40 hover:bg-white/10"
            >
              Zurück zum Dashboard
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  const activeCount = boards.filter((b) => b.is_active).length;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] p-6 text-white selection:bg-cyan-400 selection:text-black lg:p-10">
      <Backdrop />

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300 backdrop-blur-xl">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400" style={{ animation: "bd-ping 1.8s ease-out infinite" }} />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
              </span>
              AeroFLY Systeme
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-black tracking-tight text-white lg:text-4xl">
                Board{" "}
                <span
                  className="bg-clip-text text-transparent"
                  style={{
                    backgroundImage: "linear-gradient(90deg,#67e8f9,#3b82f6,#a78bfa,#67e8f9)",
                    backgroundSize: "200% auto",
                    animation: "bd-shimmer 6s linear infinite",
                  }}
                >
                  Übersicht
                </span>
              </h1>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.2)]">
                👑 Manager
              </span>
            </div>
            <p className="text-xs text-slate-400 lg:text-sm">
              Verwalte und verbinde dich direkt mit deinen registrierten AeroFLY-Systemen.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="hidden items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 font-mono text-[11px] backdrop-blur-xl md:flex">
              <span className="text-slate-400">
                Boards <strong className="text-white tabular-nums">{boards.length}</strong>
              </span>
              <span className="h-4 w-px bg-white/10" />
              <span className="text-slate-400">
                Aktiv <strong className="text-emerald-400 tabular-nums">{activeCount}</strong>
              </span>
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push("/dashboard")}
              className="cursor-pointer rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl transition-all hover:bg-cyan-500/20 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]"
            >
              ← Dashboard
            </motion.button>
          </div>
        </motion.div>

        {boards.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto mt-12 max-w-lg rounded-3xl border border-dashed border-white/[0.12] bg-white/[0.03] p-12 text-center backdrop-blur-2xl"
          >
            <div className="mb-3 text-4xl">📺</div>
            <h3 className="mb-1 text-lg font-bold text-white">Keine Boards gefunden</h3>
            <p className="text-xs text-slate-400">
              Es wurden noch keine Boards in der Datenbank registriert.
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {boards.map((board, i) => (
              <motion.div
                key={board.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.07 * i, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4 }}
                onMouseMove={handleCardMove}
                className={`bd-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 shadow-xl backdrop-blur-2xl transition-colors duration-300 ${
                  board.is_active
                    ? "border-white/[0.1] bg-white/[0.04] hover:border-cyan-400/40"
                    : "border-white/[0.06] bg-white/[0.02] hover:border-white/15"
                }`}
              >
                <span className="pointer-events-none absolute -right-2 -top-4 select-none text-7xl font-black text-white/[0.03] transition-colors group-hover:text-cyan-300/[0.07]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`absolute inset-y-0 left-0 w-1 ${
                    board.is_active ? "bg-gradient-to-b from-emerald-300 to-cyan-500" : "bg-slate-700"
                  }`}
                />

                <div className="relative">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-lg text-cyan-400 shadow-[0_0_22px_rgba(34,211,238,0.15)] transition-transform duration-300 group-hover:scale-110">
                        📺
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-white transition-colors group-hover:text-cyan-300">
                          {board.name}
                        </h3>
                        <span className="block max-w-[180px] truncate font-mono text-[10px] text-slate-500">
                          ID: {board.id}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
                        board.is_active
                          ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.2)]"
                          : "border border-slate-700/50 bg-slate-800/80 text-slate-500"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          board.is_active ? "animate-pulse bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-slate-500"
                        }`}
                      />
                      {board.is_active ? "Aktiv" : "Offline"}
                    </span>
                  </div>
                </div>

                <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.08] pt-5">
                  <span className="text-xs font-medium text-slate-400">Lokale Steuerung</span>

                  {board.is_active ? (
                    <a
                      href={board.local_url || "http://localhost:1420/"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/btn relative flex items-center gap-1.5 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-shadow hover:shadow-[0_0_32px_rgba(34,211,238,0.55)]"
                    >
                      <span className="relative z-10">Lokal öffnen ↗</span>
                      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover/btn:translate-x-full" />
                    </a>
                  ) : (
                    <button
                      disabled
                      className="cursor-not-allowed rounded-xl border border-white/5 bg-white/5 px-4 py-2 text-xs font-bold text-slate-600"
                    >
                      Offline
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
