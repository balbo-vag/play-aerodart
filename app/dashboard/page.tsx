"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface UserProfile {
  username: string;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function loadUserData() {
      // 1. Session prüfen
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      // 2. Profil aus DB laden
      const { data, error } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", session.user.id)
        .single();

      if (data) {
        setProfile(data);
      } else {
        // Fallback, falls Metadaten existieren
        setProfile({
          username: session.user.user_metadata?.username || "Spieler",
        });
      }

      setLoading(false);
    }

    loadUserData();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Lade AeroDart Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
            <span className="font-black tracking-widest text-lg text-white">AERODART</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-full px-3 py-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono font-medium text-slate-200">
                @{profile?.username}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="text-xs text-slate-400 hover:text-red-400 transition-colors uppercase tracking-wider font-semibold"
            >
              Abmelden
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Banner / Schnellstart */}
        <section className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900/90 to-emerald-950/40 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
              Pro-Tour Ready
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              WILLKOMMEN ZURÜCK, <span className="text-emerald-400 uppercase">@{profile?.username}</span>!
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Starte ein lokales Spiel am Board, fordere Online-Gegner heraus oder analysiere deine Performance in den Echtzeit-Statistiken.
            </p>
            
            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={() => alert("Scorer wird als Nächstes gebaut!")}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3.5 rounded-xl transition-all text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-95"
              >
                🎯 Neues Spiel Starten
              </button>
              <button
                onClick={() => alert("Training wird vorbereitet.")}
                className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-6 py-3.5 rounded-xl transition-all text-sm uppercase tracking-wider border border-slate-700 active:scale-95"
              >
                🏋️ Training & Bots
              </button>
            </div>
          </div>
        </section>

        {/* Quick Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">3-Dart Average</p>
            <p className="text-2xl font-black text-white mt-1 font-mono">0.00</p>
            <p className="text-[10px] text-slate-500 mt-1">Letzte 10 Spiele</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">Checkout Quote</p>
            <p className="text-2xl font-black text-emerald-400 mt-1 font-mono">0.0%</p>
            <p className="text-[10px] text-slate-500 mt-1">0 / 0 Versuche</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">180er Treffer</p>
            <p className="text-2xl font-black text-amber-400 mt-1 font-mono">0</p>
            <p className="text-[10px] text-slate-500 mt-1">Gesamt</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">Spiele Gewonnen</p>
            <p className="text-2xl font-black text-white mt-1 font-mono">0</p>
            <p className="text-[10px] text-slate-500 mt-1">Sieg-Quote 0%</p>
          </div>
        </section>

        {/* Platzhalter für Match-Historie & Freundesliste */}
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4">Letzte Matches</h3>
            <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500">Noch keine Spiele absolviert. Starte dein erstes Match!</p>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4">Freunde Online</h3>
            <div className="text-center py-12 border border-dashed border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500">Deine Freundesliste ist noch leer.</p>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
