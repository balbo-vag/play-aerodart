// lib/config.ts

// Liste aller Manager-UIDs
export const MANAGER_UIDS = [
  "8d61f8c0-5a0c-4558-bc89-4ce0af66aecd",
];

// Liste aller Influencer-UIDs
export const INFLUENCER_UIDS = [
  "46d38136-9bfb-4fd6-b17f-41eeab0294e8",
  "DEINE_INFLUENCER_UID_2",
];

// Hilfsfunktion zur Rollenprüfung
export function getUserRole(userId?: string): "manager" | "influencer" | null {
  if (!userId) return null;
  if (MANAGER_UIDS.includes(userId)) return "manager";
  if (INFLUENCER_UIDS.includes(userId)) return "influencer";
  return null;
}

export function canCreateTournament(userId?: string): boolean {
  return getUserRole(userId) !== null;
}

// PUSH