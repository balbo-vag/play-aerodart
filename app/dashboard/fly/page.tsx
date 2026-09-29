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
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setIsSubscribed(true);
      setEmail("");
    }
  };

  const highlightFeatures = [
    {
      icon: "📷",
      title: "KI-Kamera-Scoring",
      desc: "Millisekunden-schnelle Treffererkennung ohne manuelles Eingeben. Jeder Dart wird in Echtzeit ausgewertet.",
      tag: "100% Automatisch",
    },
    {
      icon: "🎯",
      title: "Keine Hardware-Hürden",
      desc: "Kompatibel mit allen gängigen Dartboards und leicht montierbar – entwickelt für Home-Setups und Vereine.",
      tag: "Plug & Play",
    },
    {
      icon: "📊",
      title: "Nahtlose AeroDart-Integration",
      desc: "Deine Treffer fließen direkt in dein AeroDart-Profil, deine Statistiken, Live-Matches und Bot-Trainings ein.",
      tag: "Sync & Analytics",
    },
    {
      icon: "⚡",
      title: "Schattenfreie Ausleuchtung",
      desc: "Präzise Optik trifft auf optimale Spielfeldausleuchtung für maximale Zuverlässigkeit bei jedem Wurf.",
      tag: "High-Precision",
    },
  ];

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-amber-500 selection:text-black">
      
      {/* Ambient Background Glows */}
      <div className="absolute top-0 right-1/4 w-[700px] h-[700px] bg-amber-500/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/3 left-[-5%] w-[500px] h-[500px] bg-orange-600/10 rounded-full blur-[180px] pointer-events-none" />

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
          className="text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-4 py-2.5 rounded-2xl hover:bg-amber-500/20 transition-all shadow-[0_0_20px_rgba(245,158,11,0.15)] backdrop-blur-xl cursor-pointer"
        >
          ← Dashboard
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-10 space-y-12 relative z-10">
        
        {/* Hero Section */}
        <div className="relative bg-gradient-to-br from-amber-500/15 via-white/[0.02] to-orange-500/5 border border-amber-500/30 rounded-3xl p-8 sm:p-12 overflow-hidden shadow-[0_0_50px_rgba(245,158,11,0.1)] backdrop-blur-2xl">
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 space-y-6 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-extrabold text-xs tracking-wider uppercase">
                🚀 Coming 2027
              </span>
              <span className="text-xs text-slate-400 font-medium">| Die Zukunft des Dartsport-Scoring</span>
            </div>
            
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              AeroFLY Autoscoring. <br />
              <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-amber-200 bg-clip-text text-transparent">
                Werfen. Erkennen. Zählen.
              </span>
            </h1>

            <p className="text-sm text-slate-300/90 leading-relaxed font-normal">
              Nie wieder manuelles Punktetippen! AeroFLY ist das intelligente Kamera-Autoscoring-System für AeroDart. Werfe einfach deine Darts – fortschrittliche Optik-Algorithmen erfassen jeden Treffer blitzschnell und übertragen die Scores automatisch in dein Match.
            </p>

            {/* Launch Counter / Status */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <div className="bg-black/40 border border-amber-500/20 rounded-2xl px-5 py-3 flex items-center gap-3 backdrop-blur-xl">
                <span className="text-xl">📅</span>
                <div>
                  <div className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Geplanter Release</div>
                  <div className="text-sm font-black text-white">Q2 / 2027</div>
                </div>
              </div>

              <div className="bg-black/40 border border-white/10 rounded-2xl px-5 py-3 flex items-center gap-3 backdrop-blur-xl">
                <span className="text-xl">🎯</span>
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Erkennungsrate</div>
                  <div className="text-sm font-black text-amber-300">&gt; 99.8% Präzision</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="space-y-4">
          <div className="flex flex-col space-y-1">
            <h2 className="text-xl font-black text-white tracking-tight">Warum AeroFLY der Gamechanger wird</h2>
            <p className="text-xs text-slate-400">Maximale Konzentration auf dein Spiel – ohne Ablenkung durch Displays.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {highlightFeatures.map((feat, idx) => (
              <div 
                key={idx}
                className="bg-white/[0.03] border border-white/[0.08] hover:border-amber-500/30 p-6 rounded-3xl space-y-3 transition-all backdrop-blur-xl hover:shadow-[0_8px_32px_rgba(245,158,11,0.1)] group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 text-xl font-bold group-hover:scale-110 transition-transform">
                    {feat.icon}
                  </div>
                  <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-xl uppercase tracking-wider">
                    {feat.tag}
                  </span>
                </div>
                <h3 className="font-bold text-white text-base tracking-tight">{feat.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Early Access / Newsletter Section */}
        <div className="bg-gradient-to-r from-amber-500/10 via-black/40 to-orange-500/10 border border-amber-500/20 rounded-3xl p-8 backdrop-blur-2xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-lg font-black text-white tracking-tight">Trage dich für den Early Access ein</h3>
            <p className="text-xs text-slate-400 max-w-md">
              Erfahre als Erster, sobald AeroFLY 2027 in die Beta-Phase startet, und sichere dir exklusive Vorbesteller-Rabatte.
            </p>
          </div>

          {isSubscribed ? (
            <div className="bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-xs px-6 py-3.5 rounded-2xl flex items-center gap-2">
              <span>✓ Du stehst auf der Warteliste für 2027!</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex w-full md:w-auto gap-2">
              <input 
                type="email" 
                required
                placeholder="Deine E-Mail-Adresse..." 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-black/60 border border-white/10 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-amber-400 w-full md:w-64 font-medium"
              />
              <button 
                type="submit"
                className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer shadow-lg hover:shadow-amber-500/20"
              >
                Benachrichtigen 🔔
              </button>
            </form>
          )}
        </div>

      </main>

      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
      <div className="lg:hidden"><BottomNav /></div>
    </div>
  );
}