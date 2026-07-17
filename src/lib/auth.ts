import { createClient } from "@supabase/supabase-js";

export function getSupabaseServerClient(token?: string) {
  const options = token 
    ? {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      }
    : undefined;

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    options
  );
}

export async function getAuthenticatedUser(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) return null;

    const token = authHeader.split(" ")[1];
    if (!token) return null;

    const supabase = getSupabaseServerClient(token);
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      console.warn("Auth token validation failed:", error?.message);
      return null;
    }

    return user;
  } catch (err) {
    console.error("Authentication helper error:", err);
    return null;
  }
}
