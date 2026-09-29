// app/api/tournaments/cron/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!; // Verwende den Service Role Key für Admin-Rechte

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

export async function GET() {
  try {
    // Ruft die Supabase-RPC-Funktion auf, die Stati prüft und Brackets erstellt
    const { error } = await supabase.rpc('check_and_start_tournaments');

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Turnier-Status erfolgreich aktualisiert.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}