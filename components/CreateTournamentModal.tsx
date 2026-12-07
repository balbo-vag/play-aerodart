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

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0e1a]";
  const fieldClass =
    "w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-base text-white transition-colors placeholder:text-slate-500 focus:border-cyan-300/60 focus:bg-white/[0.05] focus:outline-none focus:ring-2 focus:ring-cyan-300/20 [color-scheme:dark]";
  const labelClass = "mb-1.5 block text-sm font-medium text-slate-300";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02030a]/80 p-4 backdrop-blur-lg">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-tournament-title"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-white/10 bg-[#0a0e1a] font-sans text-slate-100 antialiased shadow-[0_40px_120px_-30px_rgba(251,146,60,0.3)]"
        >
          <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-amber-400/15 blur-[90px]" />

          <div className="relative flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 pb-5 pt-6 sm:px-8 sm:pt-8">
            <div className="space-y-2">
              <h2 id="create-tournament-title" className="text-2xl font-bold tracking-tight text-white">
                🏆 NEUES TURNIER ERSTELLEN
              </h2>
              <p className="flex items-center gap-2 text-sm text-slate-400">
                Rolle:{" "}
                <span className="rounded-full bg-amber-300/10 px-2.5 py-0.5 text-xs font-semibold uppercase text-amber-200 ring-1 ring-amber-300/25">
                  {userRole || "User"}
                </span>
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Schließen"
              className={`grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white ${focusRing}`}
            >
              ✕
            </button>
          </div>

          <div className="relative px-6 pb-6 pt-5 sm:px-8 sm:pb-8">
            {errorMsg && (
              <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-sm text-rose-200">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-400" />
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="ctm-title" className={labelClass}>Turnier Name *</label>
                <input
                  id="ctm-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="z.B. AeroDart Championship #1"
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="ctm-format" className={labelClass}>Spiel-Modus</label>
                <select
                  id="ctm-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className={fieldClass}
                >
                  <option value="501 - First to 3 Legs">501 - First to 3 Legs</option>
                  <option value="501 - First to 5 Legs">501 - First to 5 Legs</option>
                  <option value="301 - Best of 3">301 - Best of 3</option>
                  <option value="Cricket">Cricket</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ctm-min" className={labelClass}>Min. Spieler</label>
                  <input
                    id="ctm-min"
                    type="number"
                    min={2}
                    value={minPlayers}
                    onChange={(e) => setMinPlayers(Number(e.target.value))}
                    className={`${fieldClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="ctm-max" className={labelClass}>Max. Spieler</label>
                  <input
                    id="ctm-max"
                    type="number"
                    min={4}
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                    className={`${fieldClass} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ctm-start" className={labelClass}>Start-Zeitpunkt *</label>
                <input
                  id="ctm-start"
                  type="datetime-local"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={fieldClass}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className={`cursor-pointer rounded-full border border-white/10 bg-transparent px-5 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white ${focusRing}`}
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`cursor-pointer rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_12px_32px_-12px_rgba(251,146,60,0.8)] transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                >
                  {isSubmitting ? "Erstelle..." : "Turnier Veröffentlichen 🚀"}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}