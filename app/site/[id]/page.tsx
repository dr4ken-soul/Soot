import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { findSite, siteSeries, getManifest } from '@/lib/dataset';
import { SiteDetailClient } from './SiteDetailClient';
import { Footer } from '@/components/Footer';
import { IconBack } from '@/components/icons';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const site = findSite(decodeURIComponent(id));
  return {
    title: site ? `${site.name} · Soot` : 'Site · Soot',
    description: site
      ? `Estimated flaring volume by year for ${site.name}, ${site.country}.`
      : 'Site detail.',
  };
}

export default async function SiteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const siteId = decodeURIComponent(id);
  const site = findSite(siteId);
  if (!site) notFound();
  const found = siteSeries(siteId);
  const manifest = getManifest();
  const series = found ? found.series : [];

  return (
    <div className="flex min-h-dvh flex-col bg-rail text-rail-ink">
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <a
          href="/"
          className="inline-flex h-11 items-center gap-2 font-body text-sm text-rail-ink underline-offset-2 hover:underline"
        >
          <IconBack className="h-5 w-5" />
          Back to map
        </a>
        <SiteDetailClient
          data={{ site, unit: manifest.unit, release: manifest.release, series }}
          defaultYear={manifest.yearRange[1]}
        />
      </main>
      <Footer />
    </div>
  );
}
