"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// 🎯 Berechtigte UIDs für Manager-Zugriff
const MANAGER_UIDS = [
  "8d61f8c0-5a0c-4558-bc89-4ce0af66aecd",
];

interface Board {
  id: string;
  name: string;
  is_active: boolean;
  local_url?: string;
  created_at?: string;
}

export default function BoardsPage() {
  const router = useRouter();
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkAuthAndFetchBoards() {
      setLoading(true);

      // 1. Session & Aktuellen User abrufen
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user;

      if (!currentUser) {
        setIsAuthorized(false);
        setLoading(false);
        return;
      }

      // 2. Prüfen, ob die UID in MANAGER_UIDS enthalten ist
      const hasAccess = MANAGER_UIDS.includes(currentUser.id);
      setIsAuthorized(hasAccess);

      if (!hasAccess) {
        setLoading(false);
        return;
      }

      // 3. Boards aus der Supabase-Datenbank abrufen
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

  // Lade-Zustand
  if (loading) {
    return (
      <div className="min-h-screen bg-[#030408] text-white flex items-center justify-center">
        <div className="flex items-center gap-3 font-mono text-sm text-slate-400">
          <span className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          Lade Boards...
        </div>
      </div>
    );
  }

  // Nicht autorisiert (Zugriff verweigert)
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#030408] text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center justify-center text-rose-400 text-2xl mb-4">
          🚫
        </div>
        <h1 className="text-2xl font-black text-rose-400 mb-2">Zugriff verweigert</h1>
        <p className="text-slate-400 text-sm max-w-md mb-6">
          Du besitzt leider keine Berechtigung, um auf die Board-Verwaltung zuzugreifen.
        </p>
        <button
          onClick={() => router.push("/dashboard")}
          className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs transition-all"
        >
          Zurück zum Dashboard
        </button>
      </div>
    );
  }

  // Hauptseite für autorisierte Manager
  return (
    <div className="min-h-screen bg-[#030408] text-white p-6 lg:p-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white">
              Board Übersicht
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-mono font-bold tracking-wider uppercase">
              👑 Manager
            </span>
          </div>
          <p className="text-slate-400 text-xs lg:text-sm">
            Verwalte und verbinde dich direkt mit deinen registrierten AeroFLY-Systemen.
          </p>
        </div>

        <button
          onClick={() => router.push("/dashboard")}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white font-medium text-xs transition-all"
        >
          ← Dashboard
        </button>
      </div>

      {/* Grid mit Boards */}
      {boards.length === 0 ? (
        <div className="bg-white/[0.02] border border-white/[0.08] rounded-3xl p-12 text-center max-w-lg mx-auto mt-12">
          <div className="text-4xl mb-3">📺</div>
          <h3 className="text-lg font-bold text-white mb-1">Keine Boards gefunden</h3>
          <p className="text-slate-400 text-xs">
            Es wurden noch keine Boards in der Supabase-Datenbank registriert.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {boards.map((board) => (
            <div
              key={board.id}
              className="bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.08] hover:border-cyan-500/30 rounded-3xl p-6 flex flex-col justify-between transition-all group shadow-xl"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-lg">
                      📺
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base group-hover:text-cyan-300 transition-colors">
                        {board.name}
                      </h3>
                      <span className="text-[10px] font-mono text-slate-500 block truncate max-w-[180px]">
                        ID: {board.id}
                      </span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 ${
                      board.is_active
                        ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
                        : "bg-slate-800/80 border border-slate-700/50 text-slate-500"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        board.is_active ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                      }`}
                    />
                    {board.is_active ? "Aktiv" : "Offline"}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-5 mt-4 border-t border-white/[0.08] flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Lokale Steuerung</span>

                {board.is_active ? (
                  <a
                    href={board.local_url || "http://localhost:1420/"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(34,211,238,0.25)] hover:shadow-[0_0_25px_rgba(34,211,238,0.45)]"
                  >
                    Lokal öffnen ↗
                  </a>
                ) : (
                  <button
                    disabled
                    className="px-4 py-2 rounded-xl bg-white/5 border border-white/5 text-slate-600 font-bold text-xs cursor-not-allowed"
                  >
                    Offline
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}