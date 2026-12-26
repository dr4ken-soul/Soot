import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { getManifest } from '@/lib/dataset';

export const metadata: Metadata = {
  title: 'Method · Soot',
  description: 'Where the flaring figures come from, what they are and what they are not.',
};

export default function MethodPage() {
  const manifest = getManifest();
  return (
    <div className="flex min-h-dvh flex-col bg-rail text-rail-ink">
      <main className="mx-auto w-full max-w-prose px-6 py-16">
        <h1 className="font-display text-[40px] leading-[48px] text-rail-ink">Method.</h1>

        <h2 className="mt-12 mb-4 font-display text-[28px] leading-[34px]">Where the figures come from</h2>
        <p className="mt-4 font-body text-base leading-7 text-rail-ink">
          The figures come from the Earth Observation Group at the Payne Institute for Public Policy,
          Colorado School of Mines. They use VIIRS Nightfire, a satellite instrument that detects heat
          from flares.
        </p>

        <h2 className="mt-12 mb-4 font-display text-[28px] leading-[34px]">What the figures are</h2>
        <p className="mt-4 font-body text-base leading-7 text-rail-ink">
          Estimates of flared volume, published as annual and monthly summaries.
        </p>

        <h2 className="mt-12 mb-4 font-display text-[28px] leading-[34px]">What the figures are not</h2>
        <p className="mt-4 font-body text-base leading-7 text-rail-ink">
          They are not measurements taken at the site, and they do not show who is responsible for a
          flare.
        </p>

        <h2 className="mt-12 mb-4 font-display text-[28px] leading-[34px]">How often they update</h2>
        <p className="mt-4 font-body text-base leading-7 text-rail-ink">
          The dataset covers 2012 to 2025. Newer figures appear only when a new release is published.
        </p>
        <p className="mt-4 font-mono text-sm text-rail-muted">
          Release {manifest.release}. Unit: {manifest.unit}. {manifest.sites.toLocaleString('en-GB')}{' '}
          sites, {manifest.annualRows.toLocaleString('en-GB')} annual rows,{' '}
          {manifest.monthlyRows.toLocaleString('en-GB')} monthly rows.
        </p>

        <h2 className="mt-12 mb-4 font-display text-[28px] leading-[34px]">Photo reports</h2>
        <p className="mt-4 font-body text-base leading-7 text-rail-ink">
          Resident reports are published as submitted and are labelled as resident reports. Staff can
          hide any report. Photos are kept only while the report is published.
        </p>

        <figure className="mt-12">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                label: 'Before',
                body: 'Satellite detections of heat from flares.',
              },
              {
                label: 'Process',
                body: 'Annual estimates of flared volume per site, and monthly estimates for the world and five countries.',
              },
              {
                label: 'Outcome',
                body: 'Published annual and monthly summaries, read by this app.',
              },
            ].map((stage, i) => (
              <div key={stage.label} className="flex flex-col gap-2">
                <svg viewBox="0 0 240 24" className="h-6 w-full" aria-hidden="true" role="presentation">
                  <path
                    d={
                      i === 0
                        ? 'M4 20 L40 20 L40 14 L90 14 L90 8 L150 8'
                        : i === 1
                          ? 'M4 8 L40 8 L40 14 L90 14 L90 18 L150 18'
                          : 'M4 18 L40 18 L40 12 L90 12 L90 6 L150 6'
                    }
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path d="M150 4 L158 8 L150 12" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                <p className="font-mono text-xs text-rail-muted">Stage {i + 1}</p>
                <p className="font-body text-base font-medium text-rail-ink">{stage.label}</p>
                <p className="font-body text-base leading-7 text-rail-ink">{stage.body}</p>
              </div>
            ))}
          </div>
        </figure>

        <figure className="mt-12">
          <div className="flex flex-wrap justify-center gap-6">
            <picture>
              <source srcSet="/mockups/m1-phone-map.webp" type="image/webp" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/mockups/m1-phone-map.png"
                alt="A phone showing the Soot map at world view, with flare points, the year select and the zoom controls."
                width={1200}
                height={1500}
                className="h-auto w-full max-w-[280px] rounded-sm"
                loading="lazy"
                decoding="async"
              />
            </picture>
            <picture>
              <source srcSet="/mockups/m2-phone-report.webp" type="image/webp" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/mockups/m2-phone-report.png"
                alt="A phone showing step 2 of the report flow, with a location placed and the note field."
                width={1200}
                height={1500}
                className="h-auto w-full max-w-[280px] rounded-sm"
                loading="lazy"
                decoding="async"
              />
            </picture>
          </div>
          <figcaption className="mt-4 font-body text-sm text-rail-muted">
            Screens captured from the live app, December 2026. Device blockout built for this project
            in Blender, so no third-party device model is used.
          </figcaption>
        </figure>

        <figure className="mt-12">
          <picture>
            <source srcSet="/mockups/m3-laptop-shell.webp" type="image/webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/mockups/m3-laptop-shell.png"
              alt="A laptop showing the three-column desktop layout: the side navigation, the map and the site detail in the right column."
              width={1500}
              height={938}
              className="h-auto w-full rounded-sm"
              loading="lazy"
              decoding="async"
            />
          </picture>
          <figcaption className="mt-4 font-body text-sm text-rail-muted">
            Screens captured from the live app, December 2026. Device blockout built for this project
            in Blender, so no third-party device model is used.
          </figcaption>
        </figure>

        <p className="mt-12 font-body text-base leading-7">
          <a href="/" className="text-rail-ink underline underline-offset-4">
            Back to the map
          </a>
        </p>
      </main>
      <div className="mt-auto">
        <Footer />
      </div>
    </div>
  );
}
