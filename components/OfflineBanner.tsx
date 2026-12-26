'use client';

import { useEffect, useState } from 'react';
import { IconCloudOff } from './icons';

/**
 * Tracks the browser's connection state.
 * @returns {boolean} True while the browser reports a connection.
 */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/**
 * The offline banner, shown only while the browser reports no connection.
 * Carries the cloud-off icon and the approved copy, so the state never depends on colour.
 * @param {{ suffix?: string }} props Optional trailing sentence, used by the report flow.
 * @returns {React.ReactNode} The banner, or nothing when online.
 */
export function OfflineBanner({ suffix }: { suffix?: string }) {
  const online = useOnline();
  if (online) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-40 flex items-center justify-center gap-2 bg-warn px-4 py-2 text-center font-body text-sm text-rail-ink"
    >
      <IconCloudOff className="h-5 w-5 shrink-0" aria-hidden />
      <span>
        You are offline. You can still read saved figures.{suffix ? ` ${suffix}` : ''}
      </span>
    </div>
  );
}
