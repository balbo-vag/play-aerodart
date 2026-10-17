import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST() {
  try {
    // 1. Zufällige Daten generieren
    const randNum = Math.floor(Math.random() * 900000 + 100000);
    const email = `event${randNum}@event-management.aerodart.de`;
    const username = `EventUser_${randNum}`;
    const password = Math.floor(Math.random() * 900000 + 100000).toString();

    // 2. Offizielle Supabase Admin API nutzen (erstellt den User inklusive aller Auth-Identities sauber!)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true,
      user_metadata: { username: username }
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const userId = authData.user.id;

    // 3. Optional: Profil in public.profiles eintragen (falls benötigt)
    await supabaseAdmin.from("profiles").upsert({
      id: userId,
      username: username,
      created_at: new Date().toISOString()
    });

    return NextResponse.json({
      success: true,
      user: {
        p_user_id: userId,
        p_email: email,
        p_username: username,
        p_password: password
      }
    });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}