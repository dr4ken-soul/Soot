import { supabaseServer, supabaseAdmin } from '@/lib/supabase/server';
import { jsonError } from '@/lib/http';

export const dynamic = 'force-dynamic';

async function requireStaff(): Promise<{ error: Response } | { admin: NonNullable<ReturnType<typeof supabaseAdmin>> }> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { error: jsonError(401, 'unauthorized', 'Sign in first.') };
  }
  let user: { id: string } | null = null;
  try {
    const supabase = await supabaseServer();
    const res = await supabase.auth.getUser();
    user = res.data.user;
  } catch {
    return { error: jsonError(401, 'unauthorized', 'Sign in first.') };
  }
  if (!user) return { error: jsonError(401, 'unauthorized', 'Sign in first.') };
  const admin = supabaseAdmin();
  if (!admin) return { error: jsonError(503, 'unavailable', 'Staff tools are not configured.') };
  const { data: row } = await admin.from('staff_members').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!row) return { error: jsonError(403, 'forbidden', 'Your account does not have staff access.') };
  return { admin };
}

export async function GET() {
  const gate = await requireStaff();
  if ('error' in gate) return gate.error;
  const { admin } = gate;
  const { data: reports, error } = await admin!
    .from('reports')
    .select('id, photo_path, lat, lng, note, classification, submitted_at, label, state')
    .order('submitted_at', { ascending: false });
  if (error) return jsonError(500, 'query_failed', 'Could not load reports.');
  const withUrls = await Promise.all((reports || []).map(async (r: { photo_path: string }) => {
    if (!r.photo_path) return { ...r, photoUrl: null };
    const { data: signed } = await admin!.storage.from('report-photos').createSignedUrl(r.photo_path, 600);
    return { ...r, photoUrl: signed?.signedUrl ?? null };
  }));
  return Response.json({ reports: withUrls });
}

export async function POST(request: Request) {
  const gate = await requireStaff();
  if ('error' in gate) return gate.error;
  const { admin } = gate;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonError(400, 'bad_json', 'Bad request body.'); }
  const id = typeof body.id === 'string' ? body.id : '';
  if (!id) return jsonError(400, 'invalid_id', 'A report id is required.');
  const { data: report } = await admin!.from('reports').select('id, photo_path, state').eq('id', id).maybeSingle();
  if (!report) return jsonError(404, 'unknown_report', 'That report does not exist.');
  if (report.state === 'hidden') return Response.json({ status: 'hidden', id });
  const { error: removeError } = await admin!.storage.from('report-photos').remove([report.photo_path]);
  if (removeError) {
    return jsonError(500, 'photo_delete_failed', 'We could not delete the photo. The report is still published. Try again.');
  }
  const { error: updateError } = await admin!.from('reports').update({ state: 'hidden' }).eq('id', id);
  if (updateError) return jsonError(500, 'hide_failed', 'We could not hide the report. Try again.');
  return Response.json({ status: 'hidden', id });
}
