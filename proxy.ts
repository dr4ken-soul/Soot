import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Refreshes the Supabase session cookie on the account routes and keeps the
 * staff area out of search results. The staff page itself still decides what a
 * visitor sees, so a signed-out visitor reaches the two-choice dialog rather
 * than a redirect, and `/api/staff/*` still answers 401 or 403 on its own.
 * @param {NextRequest} request The incoming request.
 * @returns {Promise<NextResponse>} The response, carrying any refreshed session cookies.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && anon) {
    const supabase = createServerClient(url, anon, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options as never),
          );
        },
      },
    });
    // Reading the user is what refreshes an expiring session cookie.
    await supabase.auth.getUser();
  }

  if (request.nextUrl.pathname.startsWith('/staff') || request.nextUrl.pathname.startsWith('/reset-password')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return response;
}

export const config = {
  matcher: ['/staff/:path*', '/reset-password/:path*', '/api/staff/:path*', '/auth/:path*'],
};
