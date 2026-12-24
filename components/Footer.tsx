'use client';

import { useCallback, useState } from 'react';
import { IconChevron } from './icons';

export function Footer({ open }: { open?: boolean }) {
  return (
    <footer className="border-t border-line-light bg-rail px-6 py-10 text-rail-muted">
      <nav className="mb-6 flex flex-wrap gap-4 font-body text-sm">
        <a href="/method" className="text-rail-ink underline underline-offset-4">
          Method
        </a>
        <a href="#licence" className="text-rail-ink underline underline-offset-4">
          Licence
        </a>
        <a href="/staff" className="text-rail-ink underline underline-offset-4">
          Staff
        </a>
      </nav>
      <p className="font-body text-sm text-rail-muted">
        Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines. VIIRS
        Nightfire, 2012 to 2025.
      </p>
      <p id="licence" className="mt-2 font-body text-sm text-rail-muted">
        Licence: CC BY-NC 4.0. Non-commercial, with no advertising and no paid tier.
      </p>
      <p className="mt-2 font-body text-sm text-rail-muted">
        OpenFreeMap © OpenMapTiles Data from OpenStreetMap.
      </p>
      <p className="mt-4 font-body text-base">
        <a href="/report" className="text-rail-ink underline underline-offset-4">
          Saw a flare? Report it.
        </a>
      </p>
    </footer>
  );
}

export function Sheet({
  titleId,
  onClose,
  children,
  placement = 'right',
}: {
  titleId: string;
  onClose?: () => void;
  children: React.ReactNode;
  placement?: 'right' | 'bottom' | 'top';
}) {
  const pos =
    placement === 'bottom'
      ? 'fixed inset-x-0 bottom-0 z-20 max-h-[70dvh] overflow-y-auto rounded-t-sm bg-rail p-4 pb-[env(safe-area-inset-bottom)] text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]'
      : placement === 'top'
        ? 'fixed inset-x-0 top-0 z-20 bg-rail p-6 text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]'
        : 'flex h-full flex-col overflow-y-auto bg-rail text-rail-ink';
  return (
    <section aria-labelledby={titleId} className={pos}>
      {children}
    </section>
  );
}
