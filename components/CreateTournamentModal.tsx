"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

interface CreateTournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string;
  userRole?: "manager" | "influencer" | null;
}

export default function CreateTournamentModal({
  isOpen,
  onClose,
  userId,
  userRole,
}: CreateTournamentModalProps) {
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("501 - First to 3 Legs");
  const [minPlayers, setMinPlayers] = useState(4);
  const [maxPlayers, setMaxPlayers] = useState(32);
  const [startTime, setStartTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !startTime) {
      setErrorMsg("Bitte fülle alle Pflichtfelder aus.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    let creatorName: string | null = null;

    // Nur bei Influencern den Namen abrufen und hinterlegen
    if (userRole === "influencer" && userId) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", userId)
        .maybeSingle();

      creatorName = profile?.username || "Influencer";
    }

    const formattedStartTime = new Date(startTime).toISOString();

    const { error } = await supabase.from("tournaments").insert({
      title,
      format,
      tag: "Official",
      min_players: Number(minPlayers),
      max_players: Number(maxPlayers),
      start_time: formattedStartTime,
      status: "registration_open",
      created_by: userId,
      creator_role: userRole || "user",
      creator_name: creatorName, // Nur bei Influencer gesetzt
    });

    setIsSubmitting(false);

    if (error) {
      console.error("Fehler beim Erstellen des Turniers:", error);
      setErrorMsg("Fehler beim Speichern: " + error.message);
    } else {
      onClose();
      window.location.reload();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-[#0a0d14] border border-white/10 w-full max-w-lg rounded-3xl p-6 shadow-2xl relative text-slate-100 font-sans"
        >
          <div className="flex justify-between items-center pb-4 border-b border-white/10 mb-5">
            <div>
              <h2 className="text-xl font-black font-mono text-white tracking-tight">
                🏆 NEUES TURNIER ERSTELLEN
              </h2>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Rolle: <span className="text-amber-400 uppercase font-bold">{userRole || "User"}</span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white text-lg font-mono p-1"
            >
              ✕
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs font-mono">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
            <div>
              <label className="block text-slate-400 mb-1">Turnier Name *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z.B. AeroDart Championship #1"
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Spiel-Modus</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-amber-500/50"
              >
                <option value="501 - First to 3 Legs">501 - First to 3 Legs</option>
                <option value="501 - First to 5 Legs">501 - First to 5 Legs</option>
                <option value="301 - Best of 3">301 - Best of 3</option>
                <option value="Cricket">Cricket</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Min. Spieler</label>
                <input
                  type="number"
                  min={2}
                  value={minPlayers}
                  onChange={(e) => setMinPlayers(Number(e.target.value))}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Max. Spieler</label>
                <input
                  type="number"
                  min={4}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-amber-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Start-Zeitpunkt *</label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-amber-500/50"
              />
            </div>

            <div className="pt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold shadow-[0_0_15px_rgba(251,191,36,0.3)] transition-all disabled:opacity-50"
              >
                {isSubmitting ? "Erstelle..." : "Turnier Veröffentlichen 🚀"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}