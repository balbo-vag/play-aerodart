import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { code } = await req.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json(
        { valid: false, reason: "Kein Einladungscode angegeben." },
        { status: 400 }
      );
    }

    const cleaned = code.trim().toUpperCase();

    const { data, error } = await supabaseAdmin
      .from("invite_codes")
      .select("id, code, email, used_by")
      .eq("code", cleaned)
      .maybeSingle();

    if (error) {
      console.error("Supabase Verify-Fehler:", error);
      return NextResponse.json(
        { valid: false, reason: "Fehler bei der Datenbankabfrage." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json({
        valid: false,
        reason: "Ungültiger Einladungscode.",
      });
    }

    if (data.used_by) {
      return NextResponse.json({
        valid: false,
        alreadyUsed: true,
        reason: "Dieser Einladungscode wurde bereits verwendet.",
      });
    }

    return NextResponse.json({
      valid: true,
      email: data.email || null,
    });
  } catch (error) {
    console.error("Verify-Route Fehler:", error);
    return NextResponse.json(
      { valid: false, reason: "Interner Serverfehler." },
      { status: 500 }
    );
  }
}