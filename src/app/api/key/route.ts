import { NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/auth";
import { encrypt, decrypt } from "@/lib/encryption";

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split(" ")[1];

    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getSupabaseServerClient(token);
    const { data, error } = await supabase
      .from("user_profiles")
      .select("gemini_key")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Profile lookup failed" }, { status: 500 });
    }

    let plainKey = "";
    if (data?.gemini_key) {
      const decrypted = decrypt(data.gemini_key);

      if (decrypted === null) {
        // Decryption failed — this means the stored ciphertext is corrupt or was
        // encrypted with a DIFFERENT secret than the one currently in env.
        // IMPORTANT: Do NOT delete the user's key here. Instead, log a server-side
        // warning so the developer can diagnose the issue (e.g. missing/wrong
        // API_KEY_ENCRYPTION_SECRET in Vercel env vars).
        console.error(
          `[key/GET] Failed to decrypt gemini_key for user ${user.id}. ` +
          "Check that API_KEY_ENCRYPTION_SECRET in Vercel matches the value used when the key was saved."
        );
        // Return empty — UI should show "no key" and prompt user to re-enter.
        // This is safer than silently wiping data that may still be recoverable.
      } else {
        plainKey = decrypted;
      }
    }

    // API key always comes from the user's DB row — no env fallback in any environment.
    // Only API_KEY_ENCRYPTION_SECRET belongs in .env.local / Vercel env vars.
    return NextResponse.json({ apiKey: plainKey });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split(" ")[1];

    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { apiKey } = await request.json();
    const encryptedKey = apiKey ? encrypt(apiKey.trim()) : null;

    const supabase = getSupabaseServerClient(token);
    const { error } = await supabase
      .from("user_profiles")
      .update({ 
        gemini_key: encryptedKey,
        updated_at: new Date().toISOString()
      })
      .eq("id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
