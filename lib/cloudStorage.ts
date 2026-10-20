import { supabase } from "./supabase";

/**
 * Lädt die Match-Historie direkt aus Supabase statt aus dem localStorage
 */
export async function fetchCloudMatchHistory(userId: string) {
  try {
    const { data, error } = await supabase
      .from("matches")
      .select("match_data")
      .eq("user_id", userId);

    if (error) throw error;
    if (data && data.length > 0) {
      // Mappt das match_data JSONB Array zurück
      return data.map((row: any) => row.match_data);
    }
    return [];
  } catch (err) {
    console.error("Fehler beim Laden der Match-Historie aus Supabase:", err);
    return [];
  }
}

/**
 * Speichert oder aktualisiert Benutzereinstellungen in Supabase
 */
export async function saveCloudSettings(userId: string, settings: any) {
  try {
    await supabase.from("user_settings").upsert([
      {
        user_id: userId,
        settings_data: settings,
        updated_at: new Date().toISOString(),
      },
    ], { onConflict: "user_id" });
  } catch (err) {
    console.error("Fehler beim Speichern der Settings in Supabase:", err);
  }
}

/**
 * Lädt die Benutzereinstellungen aus Supabase
 */
export async function fetchCloudSettings(userId: string) {
  try {
    const { data, error } = await supabase
      .from("user_settings")
      .select("settings_data")
      .eq("user_id", userId)
      .maybeSingle();

    if (!error && data) {
      return data.settings_data;
    }
    return null;
  } catch (err) {
    console.error("Fehler beim Laden der Settings aus Supabase:", err);
    return null;
  }
}