"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

export default function TournamentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const tournamentId = resolvedParams.id;
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [tournament, setTournament] = useState<any>(null);
  const [participants, setParticipants] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initTournament() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) {
        router.push("/login");
        return;
      }
      setUser(session.user);

      // 1. Turnier in Supabase suchen oder initialisieren
      let { data: tournData, error } = await supabase
        .from("tournaments")
        .select("*")
        .eq("id", tournamentId)
        .single();

      if (!tournData) {
        // Falls das Turnier frisch über die ID aufgerufen wurde, legen wir es dynamisch an
        const initialData = {
          id: tournamentId,
          title: tournamentId.includes("flyhigh") ? "FlyHigh Sprint" : tournamentId.includes("aeromasters") ? "AeroMasters Cup" : "Nightflight Open",
          status: "open", // open, active, completed, cancelled
          participants: [session.user.id], // Direkt Ersteller oder leer starten
          winner_id: null,
        };
        const { data: inserted } = await supabase.from("tournaments").insert([initialData]).select().single();
        tournData = inserted;
      }

      if (tournData) {
        setTournament(tournData);
        setParticipants(tournData.participants || []);
      }
      setLoading(false);
    }

    initTournament();
  }, [tournamentId, router]);

  const handleRegister = async () => {
    if (!user || participants.includes(user.id)) return;
    const updatedParticipants = [...participants, user.id];

    setParticipants(updatedParticipants);
    await supabase
      .from("tournaments")
      .update({ participants: updatedParticipants })
      .eq("id", tournamentId);
  };

  if (loading) {
    return <div className="min-h-screen bg-[#070913] text-white flex items-center justify-center font-mono">Lade Turnier-Arena...</div>;
  }

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 font-sans pb-32 relative overflow-hidden">
      <Sidebar />

      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-[#070913]/80 sticky top-0 z-30 backdrop-blur-2xl">
        <button onClick={() => router.push("/dashboard")} className="text-xs font-mono text-cyan-400 hover:underline">
          ← Zurück zum Dashboard
        </button>
        <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">Turnier ID: {tournamentId}</span>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <span className="bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 px-3 py-1 rounded-full font-mono text-xs">
              Live Arena
            </span>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/30">
              Anmeldung aktiv
            </span>
          </div>

          <div>
            <h1 className="text-3xl font-black text-white">{tournament?.title || "Turnier"}</h1>
            <p className="text-sm text-slate-400 mt-1">Einzigartiger Turnier-Space. Spieler kämpfen im KO-System um die Krone.</p>
          </div>

          <div className="bg-black/40 border border-white/10 rounded-2xl p-5 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-400">Angemeldete Spieler:</span>
              <strong className="text-cyan-300 font-mono text-lg">{participants.length} / 32</strong>
            </div>
            <p className="text-xs text-amber-300/80">
              ⚠️ Hinweis: Startet das Turnier mit weniger als 4 Teilnehmern nach Ablauf der Anmeldezeit, wird es automatisch gelöscht.
            </p>
          </div>

          {participants.includes(user?.id) ? (
            <div className="w-full py-3.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 rounded-xl font-bold text-center text-sm">
              ✅ Du bist erfolgreich für dieses Turnier angemeldet!
            </div>
          ) : (
            <button 
              onClick={handleRegister}
              className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.4)] transition-all"
            >
              Jetzt für Turnier anmelden 🚀
            </button>
          )}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}