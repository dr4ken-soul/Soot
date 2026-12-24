import type { Metadata } from 'next';
import { ReportPanel } from '@/components/ReportPanel';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Report a flare · Soot',
};

export default function ReportPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-rail text-rail-ink">
      <main className="mx-auto w-full max-w-prose flex-1 px-6 py-10">
        <ReportPanel lat={null} lng={null} />
      </main>
      <div className="mt-auto">
        <Footer />
      </div>
    </div>
  );
}
