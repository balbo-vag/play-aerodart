"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Banned-Words-Liste (kann beliebig erweitert werden)
const BANNED_WORDS = [
  "admin", "administrator", "moderator", "aerodart", "support", "official",
  "hitler", "nazi", "fuck", "shit", "asshole", "bitch", "nigger", "cunt"
];

interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string | null;
  createdAt: string;
  usernameChangedAt?: string | null;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  // Username Edit States
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [isUsernameValid, setIsUsernameValid] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [savingUsername, setSavingUsername] = useState(false);

  useEffect(() => {
    async function loadUserData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("id, username, avatar_url, username_changed_at")
        .eq("id", session.user.id)
        .maybeSingle();

      setProfile({
        id: session.user.id,
        username: data?.username || session.user.user_metadata?.username || "Spieler",
        email: session.user.email || "",
        avatarUrl: data?.avatar_url || session.user.user_metadata?.avatar_url || null,
        createdAt: new Date(session.user.created_at).toLocaleDateString("de-DE"),
        usernameChangedAt: data?.username_changed_at || null,
      });

      setLoading(false);
    }

    loadUserData();
  }, [router]);

  // Prüfung auf 14-Tage Sperre
  const getDaysUntilChange = (): number => {
    if (!profile?.usernameChangedAt) return 0;
    const lastChanged = new Date(profile.usernameChangedAt).getTime();
    const now = new Date().getTime();
    const diffDays = Math.ceil((now - lastChanged) / (1000 * 3600 * 24));
    return diffDays < 14 ? 14 - diffDays : 0;
  };

  // ECHTZEIT PRÜFUNG DES BENUTZERNAMENS
  const checkUsernameAvailability = useCallback(
    async (val: string) => {
      const cleanVal = val.trim().toLowerCase();

      if (!cleanVal) {
        setUsernameError(null);
        setIsUsernameValid(false);
        return;
      }

      if (cleanVal.length < 3) {
        setUsernameError("Mindestens 3 Zeichen erforderlich.");
        setIsUsernameValid(false);
        return;
      }

      if (cleanVal.length > 18) {
        setUsernameError("Maximal 18 Zeichen erlaubt.");
        setIsUsernameValid(false);
        return;
      }

      if (!/^[a-zA-Z0-9_]+$/.test(cleanVal)) {
        setUsernameError("Nur Buchstaben, Zahlen und Unterstriche allowed.");
        setIsUsernameValid(false);
        return;
      }

      // 1. Banned Words Check
      const containsBanned = BANNED_WORDS.some((word) => cleanVal.includes(word));
      if (containsBanned) {
        setUsernameError("Dieser Name enthält nicht erlaubte Begriffe.");
        setIsUsernameValid(false);
        return;
      }

      if (cleanVal === profile?.username.toLowerCase()) {
        setUsernameError("Das ist bereits dein aktueller Name.");
        setIsUsernameValid(false);
        return;
      }

      // 2. Supabase DB Check auf Vergebenheit
      setIsCheckingUsername(true);
      const { data } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", cleanVal)
        .neq("id", profile?.id)
        .maybeSingle();

      setIsCheckingUsername(false);

      if (data) {
        setUsernameError("Dieser Benutzername ist bereits vergeben.");
        setIsUsernameValid(false);
      } else {
        setUsernameError(null);
        setIsUsernameValid(true);
      }
    },
    [profile]
  );

  const handleUsernameInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNewUsername(val);
    checkUsernameAvailability(val);
  };

  const handleSaveUsername = async () => {
    if (!isUsernameValid || !profile) return;

    setSavingUsername(true);
    const now = new Date().toISOString();

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          username: newUsername.trim(),
          username_changed_at: now,
        })
        .eq("id", profile.id);

      if (error) throw error;

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              username: newUsername.trim(),
              usernameChangedAt: now,
            }
          : null
      );

      setIsEditingUsername(false);
      setNewUsername("");
      alert("Benutzername erfolgreich geändert!");
    } catch (err: any) {
      alert("Fehler beim Speichern: " + err.message);
    } finally {
      setSavingUsername(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${profile.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);
      const publicUrl = data.publicUrl;

      await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", profile.id);

      setProfile((prev) => (prev ? { ...prev, avatarUrl: publicUrl } : null));
    } catch (err) {
      alert("Fehler beim Hochladen.");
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

  const daysLeft = getDaysUntilChange();

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28 animate-fadeIn transition-all duration-300">
      {/* HEADER */}
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain hover:scale-105 transition-transform" />
        </div>

        <button
          onClick={() => router.push("/dashboard")}
          className="text-xs text-rose-500 hover:text-rose-400 transition-colors uppercase tracking-wider font-extrabold"
        >
          ← Zurück
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl p-6 shadow-2xl space-y-6">
          
          {/* AVATAR UPLOAD */}
          <div className="flex flex-col items-center text-center space-y-3 pb-6 border-b border-slate-800/80">
            <label className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-rose-500 to-emerald-500 p-[2px] shadow-xl shadow-rose-500/20 cursor-pointer group transition-transform duration-300 hover:scale-105">
              <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
              <div className="w-full h-full bg-slate-950 rounded-[22px] overflow-hidden flex items-center justify-center relative">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Profilbild" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-black text-rose-500 font-mono">
                    {profile?.username.charAt(0).toUpperCase()}
                  </span>
                )}
                
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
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

          {/* USERNAME EDIT BEREICH */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-wider text-rose-400 font-extrabold">Account Einstellungen</h3>
            
            <div className="space-y-3">
              <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4 transition-all">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Nutzername</p>
                    <p className="text-sm font-mono text-white font-bold mt-0.5">@{profile?.username}</p>
                  </div>

                  {daysLeft === 0 ? (
                    <button
                      onClick={() => setIsEditingUsername(!isEditingUsername)}
                      className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-3 py-1.5 rounded-xl uppercase hover:bg-emerald-500 hover:text-slate-950 transition-all"
                    >
                      {isEditingUsername ? "Abbrechen" : "Ändern"}
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-xl">
                      🔒 Noch {daysLeft} Tag(e) gesperrt
                    </span>
                  )}
                </div>

                {/* BEARBEITUNGS-FORMULAR */}
                {isEditingUsername && (
                  <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-mono">Neuer Nutzername eingeben:</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={newUsername}
                          onChange={handleUsernameInputChange}
                          placeholder="z.B. DartKing99"
                          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-rose-500 pr-8"
                        />
                        {isCheckingUsername && (
                          <div className="absolute right-3 top-3 w-3 h-3 border border-emerald-400 border-t-transparent rounded-full animate-spin" />
                        )}
                      </div>

                      {/* ECHTZEIT FEEDBACK */}
                      {usernameError && (
                        <p className="text-[10px] text-rose-500 font-mono mt-1">❌ {usernameError}</p>
                      )}
                      {isUsernameValid && !isCheckingUsername && (
                        <p className="text-[10px] text-emerald-400 font-mono mt-1">✓ Dieser Name ist verfügbar!</p>
                      )}
                    </div>

                    <p className="text-[9px] text-slate-500 font-mono leading-relaxed">
                      ⚠️ Hinweis: Der Benutzername kann nach der Änderung für <strong>14 Tage</strong> nicht erneut angepasst werden.
                    </p>

                    <button
                      onClick={handleSaveUsername}
                      disabled={!isUsernameValid || savingUsername}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black py-2.5 rounded-xl uppercase tracking-wider text-xs shadow-lg transition-all"
                    >
                      {savingUsername ? "Wird gespeichert..." : "Jetzt Ändern & Sperren"}
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4">
                <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">E-Mail Adresse</p>
                <p className="text-sm font-mono text-white font-bold mt-1">{profile?.email}</p>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* FLOATING BOTTOM BAR */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span className="text-base">🏆</span>
          <span>Ranking</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}
