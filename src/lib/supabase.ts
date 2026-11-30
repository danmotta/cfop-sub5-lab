import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { LabBackupData } from "@/types/cfop";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }
  return client;
}

const ROW_ID = "default_user_lab";

export async function pushLabStateToSupabase(
  data: LabBackupData
): Promise<{ ok: boolean; error?: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: "Supabase não configurado" };
  try {
    const { error } = await sb.from("cfop_lab_state").upsert(
      {
        id: ROW_ID,
        payload: data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao sincronizar",
    };
  }
}

export async function pullLabStateFromSupabase(): Promise<{
  data: LabBackupData | null;
  error?: string;
}> {
  const sb = getSupabaseClient();
  if (!sb) return { data: null, error: "Supabase não configurado" };
  try {
    const { data, error } = await sb
      .from("cfop_lab_state")
      .select("payload")
      .eq("id", ROW_ID)
      .maybeSingle();
    if (error) return { data: null, error: error.message };
    return { data: (data?.payload as LabBackupData) ?? null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Erro ao carregar nuvem",
    };
  }
}
