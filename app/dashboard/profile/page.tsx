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
  email: string;
  createdAt: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function loadUserData() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", session.user.id)
        .single();

      setProfile({
        username: data?.username || session.user.user_metadata?.username || "Spieler",
        email: session.user.email || "",
        createdAt: new Date(session.user.created_at).toLocaleDateString("de-DE"),
      });

      setLoading(false);
    }

    loadUserData();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Lade Profil...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
            <img src="/logo.png" alt="AeroDart Logo" className="h-9 w-auto object-contain" />
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="text-xs text-slate-400 hover:text-white transition-colors uppercase tracking-wider font-semibold"
          >
            ← Zurück zum Dashboard
          </button>
        </div>
      </header>

      {/* Main Profile View */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl">
          <div className="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-slate-800">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 text-3xl font-black shadow-lg shadow-emerald-500/20 font-mono">
              {profile?.username.charAt(0).toUpperCase()}
            </div>
            <div className="text-center md:text-left space-y-1">
              <h1 className="text-2xl font-bold text-white font-mono">@{profile?.username}</h1>
              <p className="text-xs text-slate-400">Mitglied seit {profile?.createdAt}</p>
            </div>
          </div>

          {/* Account Details */}
          <div className="pt-6 space-y-4">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 font-medium">Account Informationen</h3>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="text-[10px] text-slate-500 uppercase font-medium">Nutzername</p>
                <p className="text-sm font-mono text-white mt-1">@{profile?.username}</p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                <p className="text-[10px] text-slate-500 uppercase font-medium">E-Mail Adresse</p>
                <p className="text-sm font-mono text-white mt-1">{profile?.email}</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
