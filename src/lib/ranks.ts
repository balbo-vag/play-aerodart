export interface RankInfo {
  name: string;
  tier: string;
  minElo: number;
  maxElo: number;
  color: string;
  badge: string;
}

export const RANKS: RankInfo[] = [
  { name: "Bronze I", tier: "Bronze", minElo: 0, maxElo: 499, color: "text-amber-700", badge: "🥉" },
  { name: "Bronze II", tier: "Bronze", minElo: 500, maxElo: 749, color: "text-amber-700", badge: "🥉" },
  { name: "Bronze III", tier: "Bronze", minElo: 750, maxElo: 999, color: "text-amber-700", badge: "🥉" },
  
  { name: "Silber I", tier: "Silber", minElo: 1000, maxElo: 1199, color: "text-slate-300", badge: "🥈" },
  { name: "Silber II", tier: "Silber", minElo: 1200, maxElo: 1349, color: "text-slate-300", badge: "🥈" },
  { name: "Silber III", tier: "Silber", minElo: 1350, maxElo: 1499, color: "text-slate-300", badge: "🥈" },

  { name: "Gold I", tier: "Gold", minElo: 1500, maxElo: 1649, color: "text-amber-400", badge: "🥇" },
  { name: "Gold II", tier: "Gold", minElo: 1650, maxElo: 1824, color: "text-amber-400", badge: "🥇" },
  { name: "Gold III", tier: "Gold", minElo: 1825, maxElo: 1999, color: "text-amber-400", badge: "🥇" },

  { name: "Platin I", tier: "Platin", minElo: 2000, maxElo: 2149, color: "text-teal-400", badge: "💎" },
  { name: "Platin II", tier: "Platin", minElo: 2150, maxElo: 2324, color: "text-teal-400", badge: "💎" },
  { name: "Platin III", tier: "Platin", minElo: 2325, maxElo: 2499, color: "text-teal-400", badge: "💎" },

  { name: "Diamant", tier: "Diamant", minElo: 2500, maxElo: 2999, color: "text-cyan-400", badge: "🔷" },
  { name: "Master", tier: "Master", minElo: 3000, maxElo: 9999, color: "text-rose-500", badge: "👑" },
];

export function getRankByElo(elo: number, gamesPlayed: number): RankInfo {
  if (gamesPlayed < 10) {
    return {
      name: "Ungewertet",
      tier: "Unranked",
      minElo: 0,
      maxElo: 0,
      color: "text-slate-400",
      badge: "🔒",
    };
  }

  const found = RANKS.find((r) => elo >= r.minElo && elo <= r.maxElo);
  return found || RANKS[RANKS.length - 1];
}
