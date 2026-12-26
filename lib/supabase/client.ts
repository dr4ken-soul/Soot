import { createBrowserClient } from '@supabase/ssr';

/**
 * The browser Supabase client, or null when the project is not configured.
 * The account pages call this, so a missing key shows the configuration
 * message rather than blanking the page.
 * @returns {ReturnType<typeof createBrowserClient> | null} The client, or null.
 */
export function supabaseBrowser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createBrowserClient(url, anon);
}
