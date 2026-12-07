import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { code, userId } = await req.json();

    if (!code || !userId) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const cleaned = code.trim().toUpperCase();

    // 1. Code als genutzt markieren
    await supabaseAdmin
      .from("invite_codes")
      .update({
        used_by: userId,
        used_at: new Date().toISOString(),
      })
      .eq("code", cleaned)
      .is("used_by", null);

    // 2. User in profiles als Testspieler markieren
    await supabaseAdmin
      .from("profiles")
      .update({
        is_tester: true,
        invite_code_used: cleaned,
      })
      .eq("id", userId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Claim-Fehler:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}