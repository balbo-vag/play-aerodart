"use client";

import { useUser, UserButton, SignInButton } from "@clerk/nextjs";

export default function Home() {
  const { user, isSignedIn, isLoaded } = useUser();

  if (!isLoaded) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">Lade...</div>;
  }

  if (!isSignedIn) {
    return (
      <main className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <img src="/logo.png" alt="AeroDart Logo" className="w-48 max-w-[200px] mb-6 object-contain" />
        <h1 className="text-2xl font-bold mb-4">AERODART PRO-TOUR</h1>
        <SignInButton mode="modal">
          <button className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3 rounded-xl uppercase text-sm transition-all shadow-lg shadow-emerald-500/20">
            Jetzt Anmelden / Registrieren
          </button>
        </SignInButton>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <header className="border-b border-slate-800 bg-slate-900/60 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="AeroDart" className="h-8 max-w-[150px] object-contain" />
          <span className="font-bold text-sm text-slate-300">PLAY<span className="text-emerald-500">.AERODART</span></span>
        </div>
        <UserButton />
      </header>

      <main className="p-6 max-w-7xl mx-auto w-full">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h1 className="text-xl font-bold text-white mb-2">Willkommen, {user.firstName || "Dart-Profi"}!</h1>
          <p className="text-slate-400 text-sm">Du bist erfolgreich eingeloggt.</p>
        </div>
      </main>
    </div>
  );
}
