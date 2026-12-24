import { findSite, getManifest, siteSeries } from '@/lib/dataset';
import { jsonError } from '@/lib/http';

export const dynamic = 'force-dynamic';

const CACHE = 'public, max-age=86400, stale-while-revalidate=604800';

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const manifest = getManifest();
  const site = findSite(id);
  if (!site) return jsonError(404, 'unknown_site', 'That site is not in the dataset.');
  const found = siteSeries(id);
  return Response.json(
    {
      site,
      unit: manifest.unit,
      release: manifest.release,
      series: found ? found.series : [],
    },
    { headers: { 'Cache-Control': CACHE } },
  );
}
