"use server";

import { createClient } from '@supabase/supabase-js';

// Server-seitiger Admin-Client mit dem Service Role Key
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function createEventUserServerSide() {
  const randNum = Math.floor(Math.random() * 900000 + 100000);
  const email = `event${randNum}@event-management.aerodart.de`;
  const username = `EventUser_${randNum}`;
  const password = Math.floor(Math.random() * 900000 + 100000).toString();

  // 1. User über die offizielle Supabase Admin-API erstellen
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username }
  });

  if (authError || !authData.user) {
    console.error("Fehler beim Erstellen des Event-Users:", authError);
    throw new Error(authError?.message || "Fehler beim Erstellen");
  }

  const userId = authData.user.id;

  // 2. Profil in public.profiles anlegen
  await supabaseAdmin.from('profiles').upsert({
    id: userId,
    username: username,
    created_at: new Date().toISOString()
  });

  // 3. Rolle 'event_user' zuweisen
  await supabaseAdmin.from('user_roles').insert({
    user_id: userId,
    role: 'event_user'
  });

  return { email, password, username };
}