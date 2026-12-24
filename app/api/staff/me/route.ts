import { supabaseServer, supabaseAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ signedIn: false, staff: false });
  const admin = supabaseAdmin();
  if (!admin) return Response.json({ signedIn: true, staff: false, email: user.email ?? null });
  const { data: row } = await admin.from('staff_members').select('user_id').eq('user_id', user.id).maybeSingle();
  return Response.json({ signedIn: true, staff: !!row, email: user.email ?? null, userId: user.id });
}
