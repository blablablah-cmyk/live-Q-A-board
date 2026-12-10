import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

/**
 * Server-only Supabase client. Uses the secret key, so never import this
 * module from a Client Component.
 */
export function getSupabase(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase environment variables. Add SUPABASE_URL and SUPABASE_SECRET_KEY to .env.local.",
    );
  }

  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}
