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
      plainKey = decrypt(data.gemini_key);
      // If a stored key fails to decrypt (e.g. key was encrypted with a former secret),
      // clean up the invalid ciphertext in DB to prevent log noise
      if (!plainKey) {
        supabase
          .from("user_profiles")
          .update({ gemini_key: null, updated_at: new Date().toISOString() })
          .eq("id", user.id)
          .then(() => {});
      }
    }

    // Fall back to server environment variable if no valid profile key is set in DB
    if (!plainKey && process.env.GEMINI_API_KEY) {
      plainKey = process.env.GEMINI_API_KEY;
    }

    return NextResponse.json({ apiKey: plainKey });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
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
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
