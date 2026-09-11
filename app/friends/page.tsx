'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { UserProfileModal } from '@/components/UserProfileModal'

export default function FriendsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Beispiel-ID des aktuell eingeloggten Users (später aus Supabase Auth holen)
  const currentUserId = "DEINE_USER_UUID_HIER" 

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!searchTerm.trim()) return

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .ilike('username', `%${searchTerm}%`)
      .limit(10)

    if (data) setSearchResults(data)
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-8">
      <div className="max-w-xl mx-auto">
        <h1 className="text-2xl font-black mb-6">Spieler finden & Freunde</h1>

        {/* Suchformular */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-8">
          <input 
            type="text"
            placeholder="Nach Username suchen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-zinc-900 border border-zinc-800 px-4 py-2.5 rounded-xl text-white focus:outline-none focus:border-emerald-600"
          />
          <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 px-6 py-2.5 rounded-xl font-semibold transition">
            Suchen
          </button>
        </form>

        {/* Suchergebnisse */}
        <div className="space-y-3">
          {searchResults.map((user) => (
            <div 
              key={user.id}
              onClick={() => { setSelectedUser(user); setIsModalOpen(true); }}
              className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center justify-between cursor-pointer hover:border-zinc-700 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center font-bold">
                  {user.username[0].toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold">{user.username}</div>
                  <div className="text-xs text-zinc-400">ELO: {user.elo}</div>
                </div>
              </div>
              <span className="text-xs text-emerald-500 font-medium">Profil ansehen →</span>
            </div>
          ))}
        </div>

        {/* Das Pop-up-Modal wird hier eingebunden */}
        <UserProfileModal 
          user={selectedUser}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          currentUserId={currentUserId}
        />

      </div>
    </div>
  )
}
