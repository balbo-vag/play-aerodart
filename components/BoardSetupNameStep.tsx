"use client";

import React, { useState } from "react";
import { supabase } from "@/lib/supabase";

interface BoardSetupProps {
  onSuccess?: () => void;
}

export default function BoardSetupNameStep({ onSuccess }: BoardSetupProps) {
  const [boardName, setBoardName] = useState("AeroFly Beta 1");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      // 1. Prüfen, ob der User in Supabase authentifiziert ist
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.user) {
        throw new Error("Bitte logge dich zuerst ein (Keine aktive Session).");
      }

      // 2. Board in Supabase-Datenbank speichern
      const { error: insertError } = await supabase.from("boards").insert([
        {
          user_id: session.user.id,
          name: boardName.trim(),
          is_active: true,
          local_url: "http://localhost:1420/",
          updated_at: new Date().toISOString(),
        },
      ]);

      if (insertError) {
        throw new Error(insertError.message);
      }

      // 3. Erfolgsfall
      if (onSuccess) {
        onSuccess();
      } else {
        alert("Board erfolgreich registriert!");
      }
    } catch (err: any) {
      console.error("Fehler beim Speichern des Boards:", err);
      // Fallback bei Netzwerkfehlern (z.B. CORS / Offline)
      if (err.message === "Failed to fetch") {
        setErrorMessage(
          "Verbindung zu Supabase fehlgeschlagen. Prüfe deine Internetverbindung und die CORS-Einstellungen in Supabase."
        );
      } else {
        setErrorMessage(err.message || "Ein unerwarteter Fehler ist aufgetreten.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-[#0a0f1d] border border-white/10 rounded-3xl p-8 shadow-2xl text-white">
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-black text-cyan-400">Board-Benennung</h2>
        <p className="text-xs text-slate-400 mt-1">
          Vergib einen Namen für dein Dartboard
        </p>
      </div>

      {/* Fehlermeldung */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-3">
          <span className="text-base shrink-0">⚠️</span>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Formular */}
      <form onSubmit={handleCompleteSetup} className="space-y-5">
        <div>
          <label className="block text-[10px] font-mono font-bold tracking-wider uppercase text-slate-400 mb-2">
            Board Name
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-4 text-slate-400 text-sm">📺</span>
            <input
              type="text"
              value={boardName}
              onChange={(e) => setBoardName(e.target.value)}
              required
              placeholder="z. B. AeroFly Beta 1"
              className="w-full pl-11 pr-4 py-3 bg-black/40 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !boardName.trim()}
          className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-extrabold text-sm flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] cursor-pointer"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              Einrichtung abschließen <span>✓</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}