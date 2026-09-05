"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
      } else {
        setUser(session.user);
        setLoading(false);
      }
    };
    checkUser();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 font-mono text-sm">Lade AeroDart...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="border-b border-slate-800 bg-slate-900/60 px-6 py-4 flex justify-between items-center backdrop-blur-md">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="AeroDart" className="h-8 max-w-[150px] w-auto object-contain" />
          <span className="font-bold tracking-wider text-sm text-slate-300">
            PLAY<span className="text-emerald-500">.AERODART</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-400 font-mono">{user?.email}</span>
          <button
            onClick={handleLogout}
            className="text-xs text-slate-400 hover:text-white bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg transition-colors"
          >
            Abmelden
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
          <h1 className="text-xl font-bold mb-2 text-white">Willkommen zurück!</h1>
          <p className="text-slate-400 text-sm">Session aktiv über Supabase Auth.</p>
        </div>
      </main>
    </div>
  );
}
