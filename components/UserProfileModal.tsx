'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export function UserProfileModal({ user, isOpen, onClose, currentUserId }: { user: any, isOpen: boolean, onClose: () => void, currentUserId: string }) {
  const [stats, setStats] = useState({ totalMatches: 0, wins: 0, losses: 0 })
  const [loading, setLoading] = useState(true)

  // Wenn das Pop-up aufgeht, laden wir die Match-Statistiken des Users
  useEffect(() => {
    if (user && isOpen) {
      fetchUserStats(user.id)
    }
  }, [user, isOpen])

  async function fetchUserStats(userId: string) {
    setLoading(true)
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .or(`player_id.eq.${userId},opponent_id.eq.${userId}`)

    if (data) {
      // Beispiel-Logik für Siege/Niederlagen
      const total = data.length
      const wins = data.filter(m => m.winner_id === userId).length
      const losses = total - wins
      setStats({ totalMatches: total, wins, losses })
    }
    setLoading(false)
  }

  async function sendFriendRequest(targetId: string) {
    const { error } = await supabase
      .from('friendships')
      .insert([{ user_id: currentUserId, friend_id: targetId, status: 'pending' }])
    
    if (error) alert("Fehler beim Senden der Anfrage");
    else alert("Freundschaftsanfrage gesendet!");
  }

  if (!isOpen || !user) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 text-white rounded-2xl p-6 shadow-2xl relative">
        
        {/* Schließen-Button */}
        <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-white">
          ✕
        </button>

        {/* Kopfbereich (Profilbild & Name) */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-zinc-800 overflow-hidden flex items-center justify-center border border-zinc-700">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl font-bold">{user.username?.[0]?.toUpperCase()}</span>
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold">{user.username}</h2>
            <p className="text-xs text-zinc-400">
              Member seit: {new Date(user.created_at).toLocaleDateString('de-DE')}
            </p>
          </div>
        </div>

        {/* Statistiken Grid */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl text-center">
            <div className="text-xs text-zinc-400 mb-1">ELO</div>
            <div className="text-lg font-black text-amber-500">{user.elo}</div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl text-center">
            <div className="text-xs text-zinc-400 mb-1">Spiele</div>
            <div className="text-lg font-black text-white">{loading ? '...' : stats.totalMatches}</div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl text-center">
            <div className="text-xs text-zinc-400 mb-1">Siege</div>
            <div className="text-lg font-black text-emerald-500">{loading ? '...' : stats.wins}</div>
          </div>
        </div>

        {/* Aktions-Buttons */}
        <div className="flex gap-3">
          <button 
            onClick={() => sendFriendRequest(user.id)}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl transition"
          >
            Freund hinzufügen
          </button>
          <button 
            onClick={() => alert("Blockieren-Funktion folgt")}
            className="bg-zinc-900 hover:bg-red-950/50 border border-zinc-800 hover:border-red-800 text-zinc-400 hover:text-red-400 px-4 py-2.5 rounded-xl transition"
          >
            Blockieren
          </button>
        </div>

      </div>
    </div>
  )
}
