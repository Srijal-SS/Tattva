import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function hasSupabaseConfig(): boolean {
  return Boolean(url && key);
}

/** Browser Supabase client, or null when env vars are missing (demo-only mode). */
export function createClient(): SupabaseClient<Database> | null {
  if (!url || !key) return null;
  return createBrowserClient<Database>(url, key);
}
