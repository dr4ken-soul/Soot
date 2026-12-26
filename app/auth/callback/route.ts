import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Completes an email confirmation or a password reset, then redirects.
 * Supabase sends either a PKCE `code`, which is exchanged against the code
 * verifier held in the request cookies, or a `token_hash` with a `type`, which
 * is verified as a one-time token. Both paths write the session cookies onto
 * the redirect response, so the page that follows is already signed in.
 * @param {Request} request The incoming confirmation or reset request.
 * @returns {Promise<Response>} A redirect to `next`, or to the staff page with a link error.
 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const nextParam = searchParams.get('next') ?? '/staff';
  // Only same-origin paths, so the link cannot be pointed at another site.
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/staff';

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.redirect(`${origin}/staff?error=link`);

  const cookieStore = await cookies();
  const res = NextResponse.redirect(`${origin}${next}`);
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        cookiesToSet.forEach(({ name, value, options }) =>
          res.cookies.set(name, value, options as never),
        );
      },
    },
  });

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return res;
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type: type as 'signup' | 'recovery' | 'email_change' | 'invite' | 'magiclink',
      token_hash: tokenHash,
    });
    if (!error) return res;
  }

  return NextResponse.redirect(`${origin}/staff?error=link`);
}
