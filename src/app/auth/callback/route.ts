import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/auth";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") || "/";
  const error = requestUrl.searchParams.get("error");
  const errorDescription = requestUrl.searchParams.get("error_description");

  // If Supabase returned an error in query params (e.g. otp_expired, access_denied)
  if (error || errorDescription) {
    const redirectUrl = new URL(next, requestUrl.origin);
    redirectUrl.searchParams.set("error", error || "auth_error");
    if (errorDescription) {
      redirectUrl.searchParams.set("error_description", errorDescription);
    }
    return NextResponse.redirect(redirectUrl);
  }

  // If PKCE exchange code is provided, exchange it for an active session
  if (code) {
    try {
      const supabase = getSupabaseServerClient();
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        console.error("Supabase code exchange error:", exchangeError.message);
        const redirectUrl = new URL(next, requestUrl.origin);
        redirectUrl.searchParams.set("error", "exchange_failed");
        redirectUrl.searchParams.set("error_description", exchangeError.message);
        return NextResponse.redirect(redirectUrl);
      }
    } catch (err: unknown) {
      console.error("Unexpected error during auth code exchange:", err);
      const redirectUrl = new URL(next, requestUrl.origin);
      redirectUrl.searchParams.set("error", "server_error");
      return NextResponse.redirect(redirectUrl);
    }
  }

  // Redirect to application root or specified target route
  return NextResponse.redirect(new URL(next, requestUrl.origin));
}
