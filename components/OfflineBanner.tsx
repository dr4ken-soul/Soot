'use client';

import { useEffect, useState } from 'react';

export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    window.addEventListener('online', () => setOnline(true));
    window.addEventListener('offline', () => setOnline(false));
  }, []);
  return online;
}

export function OfflineBanner({ suffix }: { suffix?: string }) {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-40 bg-warn px-4 py-2 text-center font-body text-sm text-rail-ink">
      You are offline. You can still read saved figures.{suffix ? ` ${suffix}` : ''}
    </div>
  );
}
