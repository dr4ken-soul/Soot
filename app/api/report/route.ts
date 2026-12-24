import { classifyPhoto } from '@/lib/classify';
import { supabaseAdmin } from '@/lib/supabase/server';
import { env, missing } from '@/lib/env';
import { jsonError } from '@/lib/http';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 8 * 1024 * 1024;

function isJpeg(b: Uint8Array) { return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff; }
function isPng(b: Uint8Array) { return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47; }

const seen = new Map<string, { reportId: string; classification: string; ts: number }>();
setInterval(() => {
  const cutoff = Date.now() - 60_000;
  for (const [k, v] of seen) if (v.ts < cutoff) seen.delete(k);
}, 30_000).unref?.();

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, 'bad_form', 'Could not parse the form data.');
  }

  const photo = form.get('photo');
  const latRaw = form.get('lat');
  const lngRaw = form.get('lng');
  const noteRaw = form.get('note');
  const requestId = form.get('requestId');

  if (!(photo instanceof File)) return jsonError(400, 'missing_photo', 'A photo is required.');
  if (photo.size > MAX_BYTES) return jsonError(400, 'photo_too_large', 'The photo must be at most 8 MB.');

  const bytes = new Uint8Array(await photo.arrayBuffer());
  const head = bytes.subarray(0, 8);
  const mime = isJpeg(head) ? 'image/jpeg' : isPng(head) ? 'image/png' : null;
  if (!mime) return jsonError(400, 'invalid_photo', 'The photo must be a JPEG or PNG.');

  const lat = Number(latRaw);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) return jsonError(400, 'invalid_lat', 'Latitude must be between -90 and 90.');
  const lng = Number(lngRaw);
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) return jsonError(400, 'invalid_lng', 'Longitude must be between -180 and 180.');

  const note = typeof noteRaw === 'string' ? noteRaw.trim().slice(0, 280) : '';
  const reqId = typeof requestId === 'string' ? requestId : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reqId)) {
    return jsonError(400, 'invalid_request_id', 'requestId must be a UUID v4.');
  }

  const prior = seen.get(reqId);
  if (prior) {
    return Response.json({ status: 'published', reportId: prior.reportId, classification: prior.classification });
  }

  const admin = supabaseAdmin();
  if (!admin) {
    return Response.json({ status: 'failed', message: 'We could not send your report. Your photo is still here. Try again.' }, { status: 503 });
  }

  const classification = await classifyPhoto(bytes, mime);

  const reportId = crypto.randomUUID();
  const ext = mime === 'image/png' ? 'png' : 'jpg';
  const photoPath = `${reportId}.${ext}`;

  const { error: uploadError } = await admin.storage
    .from('report-photos')
    .upload(photoPath, bytes, { contentType: mime, upsert: false });
  if (uploadError) {
    return Response.json({ status: 'failed', message: 'We could not send your report. Your photo is still here. Try again.' }, { status: 500 });
  }

  const { error: insertError } = await admin.from('reports').insert({
    id: reportId,
    photo_path: photoPath,
    lat,
    lng,
    note: note || null,
    classification,
    label: 'resident_report',
    state: 'published',
  });

  if (insertError) {
    await admin.storage.from('report-photos').remove([photoPath]);
    return Response.json({ status: 'failed', message: 'We could not send your report. Your photo is still here. Try again.' }, { status: 500 });
  }

  seen.set(reqId, { reportId, classification, ts: Date.now() });
  return Response.json({ status: 'published', reportId, classification }, { status: 201 });
}
