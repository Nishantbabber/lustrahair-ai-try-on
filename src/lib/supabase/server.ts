import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

let cachedClient: SupabaseClient<Database> | null = null;

function getSupabaseServerConfig(): { url: string; secretKey: string } {
  const url = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url) {
    throw new Error("Missing required environment variable: SUPABASE_URL");
  }

  if (!secretKey) {
    throw new Error(
      "Missing required environment variable: SUPABASE_SECRET_KEY"
    );
  }

  return { url, secretKey };
}

/**
 * Creates a new server-only Supabase client using the service-role secret key.
 * Session persistence and token refresh are disabled for stateless server usage.
 */
export function createSupabaseServerClient(): SupabaseClient<Database> {
  const { url, secretKey } = getSupabaseServerConfig();

  return createClient<Database>(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Returns a lazily initialized singleton server-only Supabase client.
 */
export function getSupabaseServerClient(): SupabaseClient<Database> {
  if (!cachedClient) {
    cachedClient = createSupabaseServerClient();
  }
  return cachedClient;
}
