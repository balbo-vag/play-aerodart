"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function X01SetupPage() {
  const router = useRouter();
  const [players, setPlayers] = useState<string[]>([""]); // Startet mit einem leeren Feld statt festen Namen
  const [startingScore, setStartingScore] = useState<number>(501);
  const [legCount, setLegCount] = useState<number>(3);
  const [setCount, setSetCount] = useState<number>(1);
  const [inputMode, setInputMode] = useState<string>("darts"); // 'darts' oder 'complete'

  const addPlayerField = () => {
    if (players.length < 8) {
      setPlayers([...players, ""]);
    }
  };

  const updatePlayerName = (index: number, value: string) => {
    const newPlayers = [...players];
    newPlayers[index] = value;
    setPlayers(newPlayers);
  };

  const removePlayerField = (index: number) => {
    if (players.length > 1) {
      setPlayers(players.filter((_, i) => i !== index));
    }
  };

  const startGame = () => {
    const validPlayers = players.filter(p => p.trim() !== "");
    if (validPlayers.length === 0) {
      alert("Bitte füge mindestens einen Spieler hinzu!");
      return;
    }

    const gameConfig = {
      players: validPlayers,
      startingScore,
      legCount,
      setCount,
      inputMode,
    };

    localStorage.setItem("x01_game_config", JSON.stringify(gameConfig));
    router.push("/play/x01/game");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 max-w-2xl mx-auto space-y-8">
      <h1 className="text-3xl font-black text-cyan-400">X01 Spiel-Setup</h1>

      <div className="space-y-4 bg-slate-900/50 p-6 rounded-3xl border border-white/10">
        <h2 className="text-lg font-bold text-slate-200">Spieler hinzufügen</h2>
        {players.map((player, index) => (
          <div key={index} className="flex gap-2">
            <input
              type="text"
              placeholder={`Spieler ${index + 1} Name`}
              value={player}
              onChange={(e) => updatePlayerName(index, e.target.value)}
              className="flex-1 bg-black/40 border border-white/10 px-4 py-3 rounded-xl text-white"
            />
            {players.length > 1 && (
              <button
                type="button"
                onClick={() => removePlayerField(index)}
                className="px-4 py-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {players.length < 8 && (
          <button
            type="button"
            onClick={addPlayerField}
            className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl font-bold text-sm text-cyan-300"
          >
            + Spieler hinzufügen
          </button>
        )}
      </div>

      <div className="space-y-4 bg-slate-900/50 p-6 rounded-3xl border border-white/10">
        <h2 className="text-lg font-bold text-slate-200">Modus & Einstellungen</h2>
        <div className="grid grid-cols-3 gap-3">
          {[301, 501, 701].map((score) => (
            <button
              key={score}
              type="button"
              onClick={() => setStartingScore(score)}
              className={`py-3 rounded-xl font-bold border ${startingScore === score ? 'bg-cyan-500 border-cyan-400 text-white' : 'bg-black/30 border-white/10 text-slate-400'}`}
            >
              {score}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={startGame}
        className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-2xl font-black uppercase text-sm tracking-wider shadow-lg"
      >
        Spiel starten 🚀
      </button>
    </div>
  );
}
