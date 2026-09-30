"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import CreateTournamentModal from "@/components/CreateTournamentModal";
import { supabase } from "@/lib/supabase";

export default function TournamentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<"manager" | "influencer" | null>(null);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [joinedTournaments, setJoinedTournaments] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState<{ [key: string]: string }>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadTournamentsData = useCallback(async (userId: string) => {
    const { data: tournData, error: tournErr } = await supabase
      .from("tournaments")
      .select("*")
      .eq("status", "registration_open")
      .order("start_time", { ascending: true });

    if (!tournErr && tournData) setTournaments(tournData);

    const { data: myParticipations } = await supabase
      .from("tournament_participants")
      .select("tournament_id")
      .eq("user_id", userId);

    if (myParticipations) {
      setJoinedTournaments(myParticipations.map((p) => p.tournament_id));
    }
  }, []);

  useEffect(() => {
    async function initSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        router.push("/login");
        return;
      }
      setUser(session.user);

      // Rolle abfragen
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .maybeSingle();

      if (profile?.role) {
        setUserRole(profile.role);
      }

      await loadTournamentsData(session.user.id);
      setLoading(false);
    }
    initSession();
  }, [router, loadTournamentsData]);

  // Realtime Countdown Timer
  useEffect(() => {
    const timer = setInterval(() => {
      const updatedTimeLeft: { [key: string]: string } = {};

      tournaments.forEach((t) => {
        const startTime = t.start_time || t.tournament_start;
        if (!startTime) return;

        const diff = new Date(startTime).getTime() - new Date().getTime();
        if (diff > 0) {
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          updatedTimeLeft[t.id] = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
        } else {
          updatedTimeLeft[t.id] = "Startet...";
        }
      });

      setTimeLeft(updatedTimeLeft);
    }, 1000);

    return () => clearInterval(timer);
  }, [tournaments]);

  const handleDeleteTournament = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Möchtest du dieses Turnier wirklich löschen?")) return;

    // Zuerst Teilnehmer löschen, um Foreign-Key-Konflikte zu vermeiden
    await supabase.from("tournament_participants").delete().eq("tournament_id", tournamentId);

    // Turnier löschen
    const { error } = await supabase.from("tournaments").delete().eq("id", tournamentId);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
    } else {
      setTournaments((prev) => prev.filter((t) => t.id !== tournamentId));
    }
  };

  const toggleRegistration = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || submittingId) return;

    setSubmittingId(tournamentId);
    const isJoined = joinedTournaments.includes(tournamentId);

    if (isJoined) {
      const { error } = await supabase
        .from("tournament_participants")
        .delete()
        .eq("tournament_id", tournamentId)
        .eq("user_id", user.id);

      if (!error) setJoinedTournaments((prev) => prev.filter((id) => id !== tournamentId));
    } else {
      const { error } = await supabase
        .from("tournament_participants")
        .insert({ tournament_id: tournamentId, user_id: user.id });

      if (!error) setJoinedTournaments((prev) => [...prev, tournamentId]);
    }
    setSubmittingId(null);
  };

  if (loading) return <div className="min-h-screen bg-[#030408] text-white flex items-center justify-center font-mono">Lade...</div>;

  const canCreate = userRole === "manager" || userRole === "influencer";

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden">
      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="px-8 py-5 border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black font-mono text-white">TURNIERE</h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Tritt einem Turnier bei oder verwalte bestehende Räume.
          </p>
        </div>

        {/* Button zum Erstellen für Manager & Influencer */}
        {canCreate && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-mono text-xs font-bold rounded-xl shadow-[0_0_15px_rgba(251,191,36,0.3)] transition-all flex items-center gap-2"
          >
            <span>+</span> Turnier Erstellen
          </button>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tournaments.length === 0 ? (
            <div className="col-span-2 bg-white/[0.02] border border-white/[0.08] rounded-3xl p-12 text-center backdrop-blur-xl">
              <p className="text-sm text-slate-400 font-mono">
                Derzeit stehen keine offenen Anmeldungen bereit.
              </p>
            </div>
          ) : (
            tournaments.map((t) => {
              const isJoined = joinedTournaments.includes(t.id);
              const isOwner = t.created_by === user?.id;

              return (
                <Link key={t.id} href={`/dashboard/tournaments/${t.id}`}>
                  <div className="bg-white/[0.04] border border-white/[0.08] hover:border-amber-500/40 rounded-3xl p-6 space-y-4 backdrop-blur-2xl relative group">
                    <div className="flex items-center justify-between text-xs">
                      <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1 rounded-xl font-mono">
                        ⏱ Start in: {timeLeft[t.id] || "--:--"}
                      </span>
                      {/* Ersteller anzeigen nur bei Influencern */}
                      {t.creator_name && (
                        <span className="text-slate-400 font-mono text-[11px] bg-white/5 px-2.5 py-1 rounded-lg">
                          Host: <strong className="text-cyan-300">{t.creator_name}</strong>
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="font-bold text-white text-lg group-hover:text-amber-300 transition-colors">
                        {t.title}
                      </h4>
                      <p className="text-xs text-slate-400 font-mono mt-1">{t.format}</p>
                    </div>

                    <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                      {/* Eigenes Turnier löschen */}
                      {isOwner ? (
                        <button
                          onClick={(e) => handleDeleteTournament(e, t.id)}
                          className="px-3 py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/40 border border-red-500/40 font-mono text-xs font-bold"
                        >
                          🗑 Löschen
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">Min. {t.min_players || 4} Spieler</span>
                      )}

                      <button
                        disabled={submittingId === t.id}
                        onClick={(e) => toggleRegistration(e, t.id)}
                        className={`px-5 py-2.5 rounded-xl font-mono text-xs font-bold ${
                          isJoined
                            ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30"
                            : "bg-amber-500 text-black hover:bg-amber-400"
                        }`}
                      >
                        {isJoined ? "Abmelden" : "Jetzt Anmelden"}
                      </button>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </main>

      <CreateTournamentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        userId={user?.id}
        userRole={userRole}
      />

      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} userData={user} />
      <BottomNav />
    </div>
  );
}

{/* PUSH */}