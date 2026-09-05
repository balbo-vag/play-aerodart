"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string | null;
  createdAt: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function loadUserData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      // Aktuellstes Profil inklusive avatar_url aus der Datenbank abfragen
      const { data } = await supabase
        .from("profiles")
        .select("id, username, avatar_url")
        .eq("id", session.user.id)
        .maybeSingle();

      setProfile({
        id: session.user.id,
        username: data?.username || session.user.user_metadata?.username || "Spieler",
        email: session.user.email || "",
        avatarUrl: data?.avatar_url || session.user.user_metadata?.avatar_url || null,
        createdAt: new Date(session.user.created_at).toLocaleDateString("de-DE"),
      });

      setLoading(false);
    }

    loadUserData();
  }, [router]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${profile.id}-${Date.now()}.${fileExt}`;

      // Upload in den Supabase Storage Bucket 'avatars'
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Öffentliche URL abrufen
      const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);
      const publicUrl = data.publicUrl;

      // In der Supabase-Datenbank für das Benutzerprofil speichern
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", profile.id);

      if (updateError) throw updateError;

      // Lokalen State aktualisieren
      setProfile((prev) => (prev ? { ...prev, avatarUrl: publicUrl } : null));
      alert("Profilbild erfolgreich geändert! Es ist jetzt überall im Dashboard & der Seitenleiste sichtbar.");
    } catch (err: any) {
      console.error(err);
      alert("Fehler beim Hochladen des Profilbilds. Stelle sicher, dass der SQL-Befehl für das 'avatars'-Bucket in Supabase ausgeführt wurde.");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28 animate-fadeIn transition-all duration-300">
      {/* HEADER */}
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md transition-all duration-300">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain hover:scale-105 transition-transform" />
        </div>

        <button
          onClick={() => router.push("/dashboard")}
          className="text-xs text-rose-500 hover:text-rose-400 transition-colors duration-200 uppercase tracking-wider font-extrabold"
        >
          ← Zurück zum Dashboard
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl p-6 shadow-2xl space-y-6 transition-all duration-300 hover:border-rose-900/60">
          
          {/* AVATAR UPLOAD BEREICH */}
          <div className="flex flex-col items-center text-center space-y-3 pb-6 border-b border-slate-800/80">
            <label className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-rose-500 to-emerald-500 p-[2px] shadow-xl shadow-rose-500/20 cursor-pointer group transition-transform duration-300 hover:scale-105">
              <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
              <div className="w-full h-full bg-slate-950 rounded-[22px] overflow-hidden flex items-center justify-center relative">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Profilbild" className="w-full h-full object-cover transition-opacity duration-300" />
                ) : (
                  <span className="text-3xl font-black text-rose-500 font-mono">
                    {profile?.username.charAt(0).toUpperCase()}
                  </span>
                )}
                
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <span className="text-base">📷</span>
                  <span className="text-[9px] text-white font-bold uppercase mt-1">
                    {uploading ? "Lädt..." : "Ändern"}
                  </span>
                </div>
              </div>
            </label>

            <div>
              <h1 className="text-xl font-black text-white font-mono uppercase tracking-wider">@{profile?.username}</h1>
              <p className="text-xs text-slate-400 mt-1">Mitglied seit {profile?.createdAt}</p>
            </div>
          </div>

          {/* USER DETAILS */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-wider text-rose-400 font-extrabold">Account Informationen</h3>
            
            <div className="space-y-3">
              <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 transition-all duration-200 hover:border-slate-700">
                <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Nutzername</p>
                <p className="text-sm font-mono text-white font-bold mt-1">@{profile?.username}</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 transition-all duration-200 hover:border-slate-700">
                <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">E-Mail Adresse</p>
                <p className="text-sm font-mono text-white font-bold mt-1">{profile?.email}</p>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* FLOATING BOTTOM BAR */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30 transition-all duration-300">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px] font-medium transition-transform duration-150 active:scale-90">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>

        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium transition-transform duration-150 active:scale-90">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>

        <button onClick={() => router.push("/dashboard/online")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium transition-transform duration-150 active:scale-90">
          <span className="text-base">🌐</span>
          <span>Online</span>
        </button>

        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px] font-medium transition-transform duration-150 active:scale-90">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}
