import type { Metadata } from 'next';
import StaffArea from '@/components/StaffArea';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Staff · Soot',
  robots: { index: false, follow: false },
};

export default function StaffPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-rail text-rail-ink">
      <main className="mx-auto w-full max-w-prose flex-1">
        <StaffArea />
      </main>
      <div className="mt-auto">
        <Footer />
      </div>
    </div>
  );
}
