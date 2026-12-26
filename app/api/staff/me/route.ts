import { supabaseServer, supabaseAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Reports whether the caller is signed in and whether their account is staff.
 * It never returns report data, so a reader learns nothing from it. When
 * Supabase is not configured, the caller is simply not signed in.
 * @returns {Promise<Response>} `{ signedIn, staff }`, with the email and user id for a signed-in caller.
 */
export async function GET(): Promise<Response> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return Response.json({ signedIn: false, staff: false });
  }
  let user: { id: string; email?: string | null } | null = null;
  try {
    const supabase = await supabaseServer();
    const res = await supabase.auth.getUser();
    user = res.data.user;
  } catch {
    return Response.json({ signedIn: false, staff: false });
  }
  if (!user) return Response.json({ signedIn: false, staff: false });
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ signedIn: true, staff: false, email: user.email ?? null });
  try {
    const { data: row } = await admin.from('staff_members').select('user_id').eq('user_id', user.id).maybeSingle();
    return Response.json({ signedIn: true, staff: !!row, email: user.email ?? null, userId: user.id });
  } catch {
    return Response.json({ signedIn: true, staff: false, email: user.email ?? null });
  }
}
