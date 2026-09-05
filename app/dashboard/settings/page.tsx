"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [acceptRequests, setAcceptRequests] = useState(true);
  const [userStatus, setUserStatus] = useState("online");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function loadSettings() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      setUserId(session.user.id);

      const { data } = await supabase
        .from("profiles")
        .select("accepts_friend_requests, status")
        .eq("id", session.user.id)
        .single();

      if (data) {
        if (data.accepts_friend_requests !== null) setAcceptRequests(data.accepts_friend_requests);
        if (data.status) setUserStatus(data.status);
      }
      setLoading(false);
    }
    loadSettings();
  }, [router]);

  async function updateSetting(newAccepts: boolean, newStatus: string) {
    setAcceptRequests(newAccepts);
    setUserStatus(newStatus);
    if (!userId) return;

    await supabase
      .from("profiles")
      .update({ accepts_friend_requests: newAccepts, status: newStatus })
      .eq("id", userId);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-rose-500 font-extrabold uppercase">
          ← Zurück
        </button>
      </header>

      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl p-6 shadow-2xl space-y-6">
          <h1 className="text-xl font-black text-white uppercase font-mono">Einstellungen</h1>

          <div className="space-y-4">
            {/* Sound Effekt */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-white">Sound-Effekte</p>
                <p className="text-[10px] text-slate-400">Treffer- und Klick-Sounds abspielen</p>
              </div>
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${
                  soundEnabled ? "bg-emerald-500" : "bg-slate-800"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    soundEnabled ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Freundschaftsanfragen erlauben */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-white">Freundschaftsanfragen</p>
                <p className="text-[10px] text-slate-400">Anfragen von anderen Spielern erlauben</p>
              </div>
              <button
                onClick={() => updateSetting(!acceptRequests, userStatus)}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${
                  acceptRequests ? "bg-emerald-500" : "bg-slate-800"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    acceptRequests ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Online Status Auswahl */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 space-y-2">
              <div>
                <p className="text-sm font-bold text-white">Online Status</p>
                <p className="text-[10px] text-slate-400">Wie wirst du für andere angezeigt?</p>
              </div>
              <select
                value={userStatus}
                onChange={(e) => updateSetting(acceptRequests, e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
              >
                <option value="online">🟢 Online</option>
                <option value="away">🟡 Abwesend</option>
                <option value="dnd">🔴 Nicht stören</option>
                <option value="invisible">⚪ Unsichtbar</option>
              </select>
            </div>

          </div>
        </div>
      </main>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span>🏠</span><span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span>🎯</span><span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>🏆</span><span>Ranking</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>📊</span><span>Stats</span>
        </button>
      </div>
    </div>
  );
}
