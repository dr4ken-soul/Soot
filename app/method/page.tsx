import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Method · Soot',
  description: 'Where the flaring figures come from, what they are and what they are not.',
};

export default function MethodPage() {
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
          <picture>
            <source srcSet="/mockups/m1-phone-map.webp" type="image/webp" />
            <img
              src="/mockups/m1-phone-map.png"
              alt="Soot on a phone: the map at world view with the year select and zoom controls."
              width={1200}
              height={1500}
              className="mx-auto block w-full max-w-[280px] rounded-sm"
            />
          </picture>
          <picture>
            <source srcSet="/mockups/m3-laptop-shell.webp" type="image/webp" />
            <img
              src="/mockups/m3-laptop-shell.png"
              alt="Soot on a laptop: the map with the side rail and site detail."
              width={1500}
              height={938}
              className="mt-6 block w-full rounded-sm"
            />
          </picture>
          <figcaption className="mt-6 font-mono text-xs text-rail-muted">
            Screens captured from the live app.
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
