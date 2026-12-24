import { getManifest, isValidYear, sitesForYear } from '@/lib/dataset';
import { jsonError } from '@/lib/http';

export const dynamic = 'force-dynamic';

const CACHE = 'public, max-age=86400, stale-while-revalidate=604800';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw = url.searchParams.get('year');
  const year = raw === null ? NaN : Number(raw);
  if (raw === null || raw.trim() === '' || !isValidYear(year)) {
    return jsonError(400, 'invalid_year', 'Year must be between 2012 and 2025.');
  }
  const manifest = getManifest();
  const sites = sitesForYear(year);
  return Response.json(
    { year, unit: manifest.unit, release: manifest.release, sites },
    { headers: { 'Cache-Control': CACHE } },
  );
}
