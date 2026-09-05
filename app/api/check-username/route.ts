import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// 1. Liste verbotener Rollen & System-Begriffe (Reservierte Namen)
const RESERVED_WORDS = [
  "aerodart",
  "admin",
  "administrator",
  "developer",
  "dev",
  "ceo",
  "support",
  "staff",
  "official",
  "team",
  "mod",
  "moderator",
  "chef",
  "mitarbeiter",
  "system",
];

// 2. Liste verbotener Begriffe (Gewalt, Extremismus, Beleidigungen & Abkürzungen)
const BANNED_WORDS = [
  // --- Gewalt, Waffen & Terror ---
  "kill",
  "killer",
  "murder",
  "tot",
  "tod",
  "mord",
  "terror",
  "blood",
  "blut",
  "weapon",
  "gun",
  "waffe",

  // --- Rechtsextremismus & NS-Symbolik ---
  "hitler",
  "nazi",
  "ss",
  "88",
  "18",
  "kkk",
  "fascist",
  "faschist",

  // --- Linksextremismus & Extremistische Symbolik ---
  "antifa",
  "acab",
  "1312",
  "raf",
  "rotearmeefraktion",
  "hammerundsichel",
  "hammer-sichel",
  "gulag",
  "stalin",
  "lenin",
  "mao",
  "anarchie",
  "anarchy",
  "schwarzerblock",
  "schwarzer-block",

  // --- Beleidigungen & Schimpfwörter (DE / EN) ---
  "arschlch",
  "arsch",
  "idiot",
  "spast",
  "hurensohn",
  "hure",
  "bastard",
  "wixer",
  "wichser",
  "missgeburt",
  "fresse",
  "penis",
  "pimmel",
  "fotze",
  "pussy",
  "fuck",
  "fucker",
  "bitch",
  "shit",
  "asshole",
  "cunt",
  "dick",
  "nigger",
  "nigga",
  "faggot",
  "retard"
];

export async function POST(request: Request) {
  try {
    const { username } = await request.json();

    if (!username) {
      return NextResponse.json({
        available: false,
        message: "Bitte gib einen Nutzernamen ein.",
      });
    }

    const lowerName = username.toLowerCase();

    // A. Format-Validierung: Min. 4 Zeichen, max. 20 Zeichen, nur A-Z, 0-9 und Bindestrich (-)
    const usernameRegex = /^[a-zA-Z0-9-]{4,20}$/;
    if (!usernameRegex.test(username)) {
      return NextResponse.json({
        available: false,
        message: "4–20 Zeichen. Nur Buchstaben, Zahlen & Bindestriche.",
      });
    }

    // B. Prüfung auf geschützte System- & Team-Namen
    const containsReserved = RESERVED_WORDS.some((word) => lowerName.includes(word));
    if (containsReserved) {
      return NextResponse.json({
        available: false,
        message: "Dieser Name beinhaltet geschützte Team-/System-Begriffe.",
      });
    }

    // C. Prüfung auf Gewalt, Extremismus (links/rechts), Beleidigungen & verbotswidrige Abkürzungen
    const containsBanned = BANNED_WORDS.some((word) => lowerName.includes(word));
    if (containsBanned) {
      return NextResponse.json({
        available: false,
        message: "Dieser Nutzername enthält unzulässige Begriffe.",
      });
    }

    // D. Verfügbarkeit in der Supabase 'profiles' Tabelle prüfen
    const { data, error } = await supabase
      .from("profiles")
      .select("username")
      .eq("username", lowerName)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { available: false, message: "Fehler bei der Datenbankabfrage." },
        { status: 500 }
      );
    }

    if (data) {
      return NextResponse.json({
        available: false,
        message: "Nutzername ist bereits vergeben.",
      });
    }

    return NextResponse.json({
      available: true,
      message: "Nutzername ist verfügbar!",
    });
  } catch (err) {
    return NextResponse.json(
      { available: false, message: "Server-Fehler." },
      { status: 500 }
    );
  }
}
