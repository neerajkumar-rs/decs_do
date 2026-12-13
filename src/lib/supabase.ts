import { createClient as createSupabaseClient, SupabaseClient } from "@supabase/supabase-js";

const rawSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const rawSupabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(
  rawSupabaseUrl &&
  rawSupabaseKey &&
  !rawSupabaseUrl.includes("placeholder-url.supabase.co") &&
  !rawSupabaseKey.includes("placeholder-anon-key")
);

const supabaseUrl = rawSupabaseUrl || "https://placeholder-url.supabase.co";
const supabaseAnonKey = rawSupabaseKey || "placeholder-anon-key";

const safeFetch: typeof fetch = async (input, init) => {
  if (!isSupabaseConfigured) {
    return new Response(
      JSON.stringify({ error: "Supabase is not configured.", message: "Supabase is not configured." }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }
  try {
    return await fetch(input, init);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error connecting to Supabase";
    console.warn("[supabase] Network fetch failed:", msg);
    return new Response(
      JSON.stringify({ error: msg, message: msg }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }
};

declare global {
  var supabase: SupabaseClient | undefined;
}

// Reuse the existing instance on globalThis in development mode to prevent Fast Refresh duplicates
export const supabase =
  globalThis.supabase ||
  createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: isSupabaseConfigured,
      persistSession: isSupabaseConfigured,
      detectSessionInUrl: isSupabaseConfigured,
    },
    global: {
      fetch: safeFetch,
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.supabase = supabase;
}
