import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Not Found',
  description: 'Page not found',
};

export default function NotFound() {
  return (
    <p className="p-4 text-center font-body text-sm text-rail-muted">This page could not be found.</p>
  );
}