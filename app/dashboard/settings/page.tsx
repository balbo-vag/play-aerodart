"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Sidebar from "@/components/Sidebar";
import BottomNav from "@/components/BottomNav";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function SettingsPage() {
  const router = useRouter();

  // Supabase & Profile States
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState("tim");
  const [acceptRequests, setAcceptRequests] = useState(true);
  const [userStatus, setUserStatus] = useState("online");

  // Local/Game Settings States
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [callerVoice, setCallerVoice] = useState("male_de");
  const [inputModeDefault, setInputModeDefault] = useState<"darts" | "total">("darts");
  const [autoNextTurn, setAutoNextTurn] = useState(false);

  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      // 1. Supabase Session laden
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }
      setUserId(session.user.id);

      // 2. Profil-Daten aus Supabase abrufen
      const { data } = await supabase
        .from("profiles")
        .select("username, accepts_friend_requests, status")
        .eq("id", session.user.id)
        .single();

      if (data) {
        if (data.username) setUsername(data.username);
        if (data.accepts_friend_requests !== null)
          setAcceptRequests(data.accepts_friend_requests);
        if (data.status) setUserStatus(data.status);
      }

      // 3. Lokale Spieleinstellungen laden
      const savedSettings = localStorage.getItem("aerodart_user_settings");
      if (savedSettings) {
        try {
          const parsed = JSON.parse(savedSettings);
          if (parsed.soundEnabled !== undefined) setSoundEnabled(parsed.soundEnabled);
          if (parsed.callerVoice) setCallerVoice(parsed.callerVoice);
          if (parsed.inputModeDefault) setInputModeDefault(parsed.inputModeDefault);
          if (parsed.autoNextTurn !== undefined) setAutoNextTurn(parsed.autoNextTurn);
        } catch (e) {
          console.error(e);
        }
      }

      setLoading(false);
    }

    loadSettings();
  }, [router]);

  // Speichern in Supabase & LocalStorage
  const handleSaveAll = async () => {
    setLoading(true);

    // Supabase Profil-Update
    if (userId) {
      await supabase
        .from("profiles")
        .update({
          username: username,
          accepts_friend_requests: acceptRequests,
          status: userStatus,
        })
        .eq("id", userId);
    }

    // LocalStorage für lokale Match- & Audio-Optionen
    const localSettings = {
      soundEnabled,
      callerVoice,
      inputModeDefault,
      autoNextTurn,
    };
    localStorage.setItem("aerodart_user_settings", JSON.stringify(localSettings));

    // Auch Sidebar-Profil aktualisieren
    const profileData = JSON.parse(localStorage.getItem("aerodart_user_profile") || "{}");
    localStorage.setItem(
      "aerodart_user_profile",
      JSON.stringify({ ...profileData, username, status: userStatus })
    );

    setLoading(false);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030408] text-slate-100 flex items-center justify-center font-mono">
        <span className="w-4 h-4 rounded-full bg-cyan-400 animate-ping mr-3" /> Lade Einstellungen...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans flex relative selection:bg-cyan-500 selection:text-black">
      {/* Background Glows */}
      <div className="fixed top-0 left-1/3 w-[600px] h-[600px] bg-cyan-600/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[150px] pointer-events-none" />

      {/* Sidebar Integration */}
      <Sidebar />

      {/* Hauptbereich */}
      <main className="flex-1 lg:ml-64 p-6 lg:p-10 pb-28 max-w-5xl mx-auto space-y-8 relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-6">
          <div>
            <h1 className="text-3xl font-black font-mono text-white tracking-tight flex items-center gap-3">
              ⚙️ EINSTELLUNGEN
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Verwalte deine Profil-Optionen, Status, Sound & Match-Präferenzen
            </p>
          </div>

          <button
            onClick={handleSaveAll}
            className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black font-mono text-xs uppercase rounded-xl transition-all shadow-lg hover:shadow-cyan-500/20 active:scale-95 cursor-pointer"
          >
            Speichern
          </button>
        </div>

        {/* Erfolgsmeldung Banner */}
        {savedMessage && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-2xl font-mono text-xs flex items-center gap-2 animate-in fade-in duration-200">
            <span>✓</span> Einstellungen erfolgreich aktualisiert!
          </div>
        )}

        <div className="space-y-6">
          {/* 1. SPIELER-PROFIL & ONLINE STATUS (Supabase) */}
          <section className="bg-white/[0.03] border border-white/[0.08] backdrop-blur-2xl rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              👤 Spieler-Profil & Status
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400 block">Benutzername</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.1] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400 block">Online-Status</label>
                <select
                  value={userStatus}
                  onChange={(e) => setUserStatus(e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.1] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono cursor-pointer"
                >
                  <option value="online">🟢 Online</option>
                  <option value="away">🟡 Abwesend</option>
                  <option value="dnd">🔴 Nicht stören</option>
                  <option value="invisible">⚪ Unsichtbar</option>
                </select>
              </div>
            </div>

            {/* Freundschaftsanfragen Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-black/30 rounded-2xl border border-white/[0.05] mt-2">
              <div>
                <span className="text-xs font-bold text-white block">Freundschaftsanfragen</span>
                <span className="text-[10px] text-slate-400">Anfragen von anderen Spielern erlauben</span>
              </div>
              <button
                onClick={() => setAcceptRequests(!acceptRequests)}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                  acceptRequests ? "bg-cyan-500" : "bg-white/10"
                }`}
              >
                <div
                  className={`bg-slate-950 w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                    acceptRequests ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </section>

          {/* 2. SOUND & CALLER EINSTELLUNGEN */}
          <section className="bg-white/[0.03] border border-white/[0.08] backdrop-blur-2xl rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              🔊 Sound & Caller
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 block">Caller Stimmen-Typ</label>
                <select
                  value={callerVoice}
                  onChange={(e) => setCallerVoice(e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.1] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono cursor-pointer"
                >
                  <option value="male_de">Russ Bray Style (Englisch)</option>
                  <option value="female_de">Standard Deutsch (Weiblich)</option>
                  <option value="off">Deaktiviert</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-3 bg-black/30 rounded-2xl border border-white/[0.05] h-full">
                <div>
                  <span className="text-xs font-bold text-white block">Soundeffekte</span>
                  <span className="text-[10px] text-slate-400">Treffer- und Klick-Sounds abspielen</span>
                </div>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                    soundEnabled ? "bg-cyan-500" : "bg-white/10"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-slate-950 transition-transform duration-200 ${
                      soundEnabled ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* 3. MATCH & BOARD EINSTELLUNGEN */}
          <section className="bg-white/[0.03] border border-white/[0.08] backdrop-blur-2xl rounded-3xl p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              🎯 Match & Eingabe-Optionen
            </h2>

            <div className="space-y-3 font-mono">
              <div className="flex items-center justify-between p-3.5 bg-black/30 rounded-2xl border border-white/[0.05]">
                <div>
                  <span className="text-xs font-bold text-white block">Standard-Eingabemodus</span>
                  <span className="text-[10px] text-slate-400">
                    Sollen beim Match-Start einzelne Darts oder Aufnahmen gewählt sein?
                  </span>
                </div>
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 gap-1">
                  <button
                    onClick={() => setInputModeDefault("darts")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      inputModeDefault === "darts" ? "bg-cyan-500 text-slate-950" : "text-slate-400"
                    }`}
                  >
                    Darts
                  </button>
                  <button
                    onClick={() => setInputModeDefault("total")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      inputModeDefault === "total" ? "bg-cyan-500 text-slate-950" : "text-slate-400"
                    }`}
                  >
                    Gesamt
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-black/30 rounded-2xl border border-white/[0.05]">
                <div>
                  <span className="text-xs font-bold text-white block">Automatischer Turn-Wechsel</span>
                  <span className="text-[10px] text-slate-400">
                    Nach 3 geworfenen Darts automatisch den nächsten Spieler aufrufen.
                  </span>
                </div>
                <button
                  onClick={() => setAutoNextTurn(!autoNextTurn)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                    autoNextTurn ? "bg-cyan-500" : "bg-white/10"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-slate-950 transition-transform duration-200 ${
                      autoNextTurn ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* Erweiterungen Platzhalter */}
          <div className="p-6 border border-dashed border-white/10 rounded-3xl text-center space-y-1">
            <span className="text-xs font-mono text-slate-500 uppercase block">🚀 Zukünftige Updates</span>
            <p className="text-[11px] text-slate-600 font-mono">
              Autodarts Hardware-Anbindung, Kamera-Kalibrierung & Benachrichtigungen.
            </p>
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNav />
    </div>
  );
}