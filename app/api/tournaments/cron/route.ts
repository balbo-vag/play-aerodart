// app/api/tournaments/cron/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Verhindert statisches Rendering der Route während des Builds
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Sicherheitsprüfung vor der Initialisierung
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return NextResponse.json(
        { success: false, error: 'Supabase Server-Variablen fehlen.' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Ruft die Supabase-RPC-Funktion auf
    const { error } = await supabase.rpc('check_and_start_tournaments');

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Turnier-Status erfolgreich aktualisiert.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}