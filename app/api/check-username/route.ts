import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: Request) {
  try {
    const { username } = await request.json();

    // 1. Format-Validierung: Min. 4 Zeichen, nur A-Z, a-z, 0-9 und Bindestrich (-)
    const usernameRegex = /^[a-zA-Z0-9-]{4,}$/;
    
    if (!username || !usernameRegex.test(username)) {
      return NextResponse.json({
        available: false,
        message: "Mindestens 4 Zeichen. Nur Buchstaben, Zahlen & Bindestriche erlaubt.",
      });
    }

    // 2. Verfügbarkeit in der Supabase 'profiles' Tabelle abfragen
    const { data, error } = await supabase
      .from("profiles")
      .select("username")
      .eq("username", username.toLowerCase())
      .maybeSingle();

    if (error) {
      return NextResponse.json({ available: false, message: "Fehler bei der Abfrage." }, { status: 500 });
    }

    if (data) {
      return NextResponse.json({ available: false, message: "Nutzername bereits vergeben." });
    }

    return NextResponse.json({ available: true, message: "Nutzername verfügbar!" });
  } catch (err) {
    return NextResponse.json({ available: false, message: "Server-Fehler." }, { status: 500 });
  }
}
