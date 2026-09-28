"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import BottomNav from "@/components/BottomNav";

export default function AeroDartFlyPage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-amber-500 selection:text-black">
      
      {/* Background Glows */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-amber-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 left-[-5%] w-[500px] h-[500px] bg-orange-600/10 rounded-full blur-[180px] pointer-events-none" />

      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-xl">
        <div className="flex items-center gap-3">
          <div className="relative w-36 h-9">
            <Image 
              src="/AeroFLY.png" 
              alt="AeroFLY Logo" 
              fill 
              className="object-contain object-left" 
              priority 
            />
          </div>
        </div>
        <button 
          onClick={() => router.push("/dashboard")}
          className="text-xs font-medium text-slate-400 hover:text-white transition-colors bg-white/[0.04] border border-white/10 px-4 py-2 rounded-xl"
        >
          ← Zurück zum Dashboard
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-12 space-y-12 relative z-10">
        
        {/* Hero Section */}
        <div className="relative bg-gradient-to-br from-amber-500/10 via-white/[0.02] to-orange-500/5 border border-amber-500/20 rounded-3xl p-8 sm:p-12 overflow-hidden shadow-2xl backdrop-blur-2xl">
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
          
          <div className="relative z-10 space-y-6 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-xs">
              ⚡ Next-Gen Flight Simulation
            </span>
            
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Der Flug deines Darts in <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent">Echtzeit</span> erleben.
            </h2>

            <p className="text-sm text-slate-300/90 leading-relaxed">
              AeroDart FLY revolutioniert die Art und Weise, wie du deine Würfe analysierst. Nutze hochentwickelte Flugbahn-Algorithmen, präzise Wurf-Vektoren und immersive 3D-Wiederholungen für jedes Segment deiner Trainingseinheit.
            </p>

            <div className="pt-4 flex flex-wrap gap-4">
              <button 
                onClick={() => alert("AeroDart FLY Session wird gestartet...")}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-extrabold text-xs tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.4)] hover:scale-105 transition-transform"
              >
                FLY-Modus starten 🚀
              </button>
              <button 
                onClick={() => router.push("/dashboard/stats")}
                className="px-6 py-3.5 rounded-2xl bg-white/[0.05] border border-white/10 text-white font-semibold text-xs hover:bg-white/[0.1] transition-all"
              >
                Wurf-Historie ansehen
              </button>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/[0.03] border border-white/[0.08] p-6 rounded-3xl space-y-3 backdrop-blur-xl">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 text-lg font-bold">
              🎯
            </div>
            <h3 className="font-bold text-white text-base">Präzisions-Tracking</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Erfasse den genauen Aufschlagwinkel und die Streuung im Board mit millimetergenauer Sensorik.</p>
          </div>

          <div className="bg-white/[0.03] border border-white/[0.08] p-6 rounded-3xl space-y-3 backdrop-blur-xl">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 text-lg font-bold">
              📈
            </div>
            <h3 className="font-bold text-white text-base">Wurf-Dynamik</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Analysiere Geschwindigkeit, Bogen und Beschleunigung bei jedem einzelnen Wurf in Echtzeit.</p>
          </div>

          <div className="bg-white/[0.03] border border-white/[0.08] p-6 rounded-3xl space-y-3 backdrop-blur-xl">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 text-lg font-bold">
              🏆
            </div>
            <h3 className="font-bold text-white text-base">Cloud Sync</h3>
            <p className="text-xs text-slate-400 leading-relaxed">Deine FLY-Statistiken werden sicher mit deinem Supabase Account synchronisiert und ausgewertet.</p>
          </div>
        </div>

      </main>

      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
      <div className="lg:hidden"><BottomNav /></div>
    </div>
  );
}