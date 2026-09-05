"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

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
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  // Username States
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [isUsernameValid, setIsUsernameValid] = useState(false);
  const [savingUsername, setSavingUsername] = useState(false);

  // Password States
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    async function loadUserData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const userId = session.user.id;
      const defaultName = session.user.user_metadata?.username || session.user.email?.split("@")[0] || "Spieler";

      let { data } = await supabase
        .from("profiles")
        .select("id, username, avatar_url")
        .eq("id", userId)
        .maybeSingle();

      if (!data) {
        const { data: inserted } = await supabase
          .from("profiles")
          .insert({ id: userId, username: defaultName, elo: 1000, games_played: 0 })
          .select()
          .single();
        data = inserted;
      }

      setProfile({
        id: userId,
        username: data?.username || defaultName,
        email: session.user.email || "",
        avatarUrl: data?.avatar_url || null,
        createdAt: new Date(session.user.created_at).toLocaleDateString("de-DE"),
      });

      setLoading(false);
    }

    loadUserData();
  }, [router]);

  const checkUsernameAvailability = useCallback(
    async (val: string) => {
      const cleanVal = val.trim().toLowerCase();
      if (!cleanVal) {
        setUsernameError(null);
        setIsUsernameValid(false);
        return;
      }
      if (cleanVal.length < 3 || cleanVal.length > 18) {
        setUsernameError("Muss zwischen 3 und 18 Zeichen lang sein.");
        setIsUsernameValid(false);
        return;
      }
      if (!/^[a-zA-Z0-9_]+$/.test(cleanVal)) {
        setUsernameError("Nur Buchstaben, Zahlen und Unterstriche erlaubt.");
        setIsUsernameValid(false);
        return;
      }
      if (BANNED_WORDS.some((word) => cleanVal.includes(word))) {
        setUsernameError("Dieser Name enthält nicht erlaubte Begriffe.");
        setIsUsernameValid(false);
        return;
      }
      if (cleanVal === profile?.username.toLowerCase()) {
        setUsernameError("Das ist bereits dein aktueller Name.");
        setIsUsernameValid(false);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("id")
        .ilike("username", cleanVal)
        .neq("id", profile?.id)
        .maybeSingle();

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
    const cleanName = newUsername.trim();

    try {
      const { error: dbError } = await supabase
        .from("profiles")
        .update({ username: cleanName })
        .eq("id", profile.id);

      if (dbError) throw dbError;
      await supabase.auth.updateUser({ data: { username: cleanName } });

      alert("Benutzername erfolgreich geändert!");
      window.location.reload();
    } catch (err: any) {
      alert("Fehler beim Speichern: " + err.message);
      setSavingUsername(false);
    }
  };

  const handleSavePassword = async () => {
    setPasswordError(null);
    if (!newPassword || newPassword.length < 6) {
      setPasswordError("Das neue Passwort muss mindestens 6 Zeichen lang sein.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Die Passwörter stimmen nicht überein.");
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      alert("Passwort erfolgreich geändert!");
      setIsEditingPassword(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordError(err.message || "Fehler beim Ändern des Passworts.");
    } finally {
      setSavingPassword(false);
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

      // In profiles speichern, damit Dashboard & Suchen es sofort auslesen
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", profile.id);

      if (updateError) throw updateError;

      setProfile((prev) => (prev ? { ...prev, avatarUrl: publicUrl } : null));
      alert("Profilbild erfolgreich aktualisiert!");
    } catch (err: any) {
      alert("Fehler beim Hochladen: " + (err.message || "Unbekannter Fehler"));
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
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-rose-500 font-extrabold uppercase">
          ← Zurück
        </button>
      </header>

      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl p-6 shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-3 pb-6 border-b border-slate-800/80">
            <label className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-rose-500 to-emerald-500 p-[2px] shadow-xl cursor-pointer group">
              <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
              <div className="w-full h-full bg-slate-950 rounded-[22px] overflow-hidden flex items-center justify-center relative">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-black text-rose-500 font-mono">
                    {profile?.username.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-base">📷</span>
                  <span className="text-[9px] text-white font-bold uppercase mt-1">
                    {uploading ? "Läd..." : "Ändern"}
                  </span>
                </div>
              </div>
            </label>
            <div>
              <h1 className="text-xl font-black text-white font-mono uppercase">@{profile?.username}</h1>
              <p className="text-xs text-slate-400 mt-1">Mitglied seit {profile?.createdAt}</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-wider text-rose-400 font-extrabold">Account Einstellungen</h3>
            
            {/* Nutzername Box */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Nutzername</p>
                  <p className="text-sm font-mono text-white font-bold mt-0.5">@{profile?.username}</p>
                </div>
                <button
                  onClick={() => setIsEditingUsername(!isEditingUsername)}
                  className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-3 py-1.5 rounded-xl uppercase hover:bg-emerald-500 hover:text-slate-950 transition-all"
                >
                  {isEditingUsername ? "Abbrechen" : "Ändern"}
                </button>
              </div>

              {isEditingUsername && (
                <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Neuer Nutzername:</label>
                    <input
                      type="text"
                      value={newUsername}
                      onChange={handleUsernameInputChange}
                      placeholder="z.B. DartKing99"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
                    />
                    {usernameError && <p className="text-[10px] text-rose-500 font-mono mt-1">❌ {usernameError}</p>}
                    {isUsernameValid && <p className="text-[10px] text-emerald-400 font-mono mt-1">✓ Verfügbar!</p>}
                  </div>
                  <button
                    onClick={handleSaveUsername}
                    disabled={!isUsernameValid || savingUsername}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black py-2.5 rounded-xl uppercase text-xs"
                  >
                    {savingUsername ? "Speichert..." : "Ändern"}
                  </button>
                </div>
              )}
            </div>

            {/* E-Mail Adresse Box */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">E-Mail Adresse</p>
              <p className="text-sm font-mono text-white font-bold mt-0.5">{profile?.email}</p>
            </div>

            {/* Passwort Ändern Box */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Passwort</p>
                  <p className="text-sm font-mono text-white font-bold mt-0.5">••••••••</p>
                </div>
                <button
                  onClick={() => setIsEditingPassword(!isEditingPassword)}
                  className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-bold px-3 py-1.5 rounded-xl uppercase hover:bg-rose-500 hover:text-white transition-all"
                >
                  {isEditingPassword ? "Abbrechen" : "Ändern"}
                </button>
              </div>

              {isEditingPassword && (
                <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Neues Passwort:</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 6 Zeichen"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-mono">Passwort bestätigen:</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Passwort wiederholen"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
                    />
                    {passwordError && <p className="text-[10px] text-rose-500 font-mono mt-1">❌ {passwordError}</p>}
                  </div>
                  <button
                    onClick={handleSavePassword}
                    disabled={savingPassword}
                    className="w-full bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-black py-2.5 rounded-xl uppercase text-xs"
                  >
                    {savingPassword ? "Speichert..." : "Passwort aktualisieren"}
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </main>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span>🏠</span><span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span>🎯</span><span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>🏆</span><span>Ranking</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>📊</span><span>Stats</span>
        </button>
      </div>
    </div>
  );
}
