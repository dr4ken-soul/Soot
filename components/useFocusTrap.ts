'use client';

import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Traps Tab inside an open dialog or sheet, closes it on Escape, moves focus
 * into it on open and returns focus to the control that opened it on close.
 * @param {boolean} open Whether the dialog or sheet is open.
 * @param {RefObject<HTMLElement | null>} ref The element that holds the dialog or sheet.
 * @param {() => void} onClose Called when Escape is pressed.
 * @param {{ trap?: boolean }} [options] Set `trap` to false for a sheet that does not hold focus.
 * @returns {void}
 */
export function useFocusTrap(
  open: boolean,
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
  options: { trap?: boolean } = {},
): void {
  const trap = options.trap !== false;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const node = ref.current;

    const focusables = () =>
      node ? Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null) : [];

    // Move focus into the dialog or sheet on open.
    const first = focusables()[0];
    if (first) first.focus();
    else node?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (!trap || e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      // Return focus to the control that opened it.
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [open, ref, onClose, trap]);
}
