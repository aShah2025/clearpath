import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OTP_TYPES = new Set<EmailOtpType>(["magiclink", "email", "signup", "invite", "recovery", "email_change"]);

/**
 * Finishes a magic-link sign-in. The destination is fixed to avoid open
 * redirects.
 *
 * Two link styles are accepted:
 * - `?code=`: the default PKCE link. Works only in the browser that asked for it.
 * - `?token_hash=&type=`: works in any browser, for example when the email is
 *   opened on a phone. Enable it by pointing the Supabase "Magic Link" email
 *   template at `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=magiclink`.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  try {
    const supabase = await createSupabaseServerClient();
    if (tokenHash && type && OTP_TYPES.has(type)) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) return NextResponse.redirect(new URL("/dashboard", url.origin));
      console.error("[auth] Token verification failed", { status: error.status });
    } else if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL("/dashboard", url.origin));
      console.error("[auth] Code exchange failed", { status: error.status });
    }
  } catch (error) {
    console.error("[auth] Callback failed", error);
  }
  return NextResponse.redirect(new URL("/sign-in?error=link", url.origin));
}
