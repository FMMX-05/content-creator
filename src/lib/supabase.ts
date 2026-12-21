import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * The one place the app connects to Supabase. It is created on first use, so a missing
 * setting shows up as a clear message on screen instead of breaking the whole page.
 */
export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart npm run dev.",
    );
  }
  // There is no sign-in against Supabase yet, so there is no session to remember.
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
