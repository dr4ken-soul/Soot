'use client';

import { useEffect, useRef, useState } from 'react';
import { IconAlert, IconCheck, IconPin } from './icons';
import { useFocusTrap } from './useFocusTrap';

type Outcome =
  | { kind: 'idle' }
  | { kind: 'sent' }
  | { kind: 'failed' };

const MAX = 8 * 1024 * 1024;

/**
 * The two-step resident report flow: a photo, then a confirmed location.
 * Sending always passes through the confirmation dialog, and one click cannot
 * send twice. On the map screen the reader places the location by tapping the
 * map; elsewhere the coordinates are typed.
 * @param {object} props Location from the map, the location callback, whether a pin can be placed, and the phone close action.
 * @returns {React.ReactNode} The report flow.
 */
export function ReportPanel({
  lat: latProp,
  lng: lngProp,
  onClosePhone,
  onLocationChange,
  pinHint,
}: {
  lat: number | null;
  lng: number | null;
  onClosePhone?: () => void;
  onLocationChange?: (lat: number | null, lng: number | null) => void;
  pinHint?: 'map' | 'close-first';
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [lat, setLat] = useState<number | null>(latProp);
  const [lng, setLng] = useState<number | null>(lngProp);
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'idle' });
  const [sentOnce, setSentOnce] = useState(false);
  const [online, setOnline] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialogHeading = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const requestRef = useRef<string>(crypto.randomUUID());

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

  useEffect(() => {
    if (latProp !== null && lngProp !== null) {
      setLat(latProp);
      setLng(lngProp);
    }
  }, [latProp, lngProp]);

  const cancelConfirmRef = useRef<() => void>(() => {});
  useFocusTrap(confirming, dialogRef, () => cancelConfirmRef.current());

  useEffect(() => {
    if (confirming) dialogHeading.current?.focus();
  }, [confirming]);

  const pickFile = (f: File | null) => {
    setFileError(null);
    if (!f) return;
    if (!['image/jpeg', 'image/png'].includes(f.type)) {
      setFileError('The photo must be a JPEG or PNG.');
      return;
    }
    if (f.size > MAX) {
      setFileError('The photo must be at most 8 MB.');
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setOutcome({ kind: 'idle' });
  };

  const openConfirm = () => {
    if (!file || lat === null || lng === null) return;
    requestRef.current = crypto.randomUUID();
    setConfirming(true);
  };

  const cancelConfirm = () => {
    setConfirming(false);
    requestAnimationFrame(() => sendRef.current?.focus());
  };
  cancelConfirmRef.current = cancelConfirm;

  /** Keeps the typed coordinates and the map pin in step. */
  const setLatLng = (nextLat: number | null, nextLng: number | null) => {
    setLat(nextLat);
    setLng(nextLng);
    onLocationChange?.(nextLat, nextLng);
  };

  const send = async () => {
    if (!file || lat === null || lng === null || sending || sentOnce) return;
    setSending(true);
    setConfirming(false);
    const form = new FormData();
    form.set('photo', file);
    form.set('lat', String(lat));
    form.set('lng', String(lng));
    form.set('note', note);
    form.set('requestId', requestRef.current);
    try {
      const res = await fetch('/api/report', { method: 'POST', body: form });
      const j = await res.json().catch(() => null);
      if (res.ok && j && j.status === 'published') {
        setOutcome({ kind: 'sent' });
        setSentOnce(true);
      } else {
        setOutcome({ kind: 'failed' });
      }
    } catch {
      setOutcome({ kind: 'failed' });
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-labelledby="report-title" className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <h1 id="report-title" className="font-display text-[28px] leading-[34px] text-rail-ink">
          Report a flare.
        </h1>
        {onClosePhone ? (
          <button
            type="button"
            onClick={onClosePhone}
            className="inline-flex h-11 shrink-0 items-center px-2 font-body text-sm underline underline-offset-2"
          >
            Close
          </button>
        ) : null}
      </div>
      <p className="font-mono text-xs text-rail-muted">Step {step} of 2</p>

      {step === 1 ? (
        <>
          <p className="font-body text-base leading-6 text-rail-ink">
            Add a photo of the flare. Please leave out people and homes.
          </p>
          <label htmlFor="report-photo" className="sr-only">
            Photo of the flare
          </label>
          <input
            ref={fileRef}
            id="report-photo"
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-11 items-center justify-center rounded-sm border border-rail-ink px-4 font-body text-sm text-rail-ink"
          >
            Choose photo
          </button>
          <p className="font-body text-xs text-rail-muted">JPEG or PNG, up to 8 MB.</p>
          {fileError ? (
            <p role="alert" className="font-body text-sm text-rail-ink">
              {fileError}
            </p>
          ) : null}
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Chosen flare photo" className="max-h-64 w-full rounded-sm object-cover" />
          ) : null}
          <button
            type="button"
            disabled={!file}
            onClick={() => setStep(2)}
            className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail disabled:opacity-50"
          >
            Next
          </button>
        </>
      ) : (
        <>
          <p className="font-body text-base leading-6 text-rail-ink">
            Confirm the location. Your report appears on the map as a resident report.
          </p>
          {pinHint ? (
            <p className="flex items-center gap-2 font-body text-sm text-rail-muted">
              <IconPin className="h-5 w-5 shrink-0" aria-hidden />
              {pinHint === 'map'
                ? 'Tap the map to place the pin, or set the coordinates below.'
                : 'Close this sheet to place a pin on the map, or set the coordinates below.'}
            </p>
          ) : null}
          <p className="font-mono text-xs text-rail-muted" aria-live="polite">
            {lat !== null && lng !== null
              ? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
              : 'No location selected. Drop a pin on the map, or set it below.'}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-body text-sm font-medium text-rail-ink">
              Latitude
              <input
                type="number"
                step="0.00001"
                min={-90}
                max={90}
                value={lat ?? ''}
                onChange={(e) => setLatLng(e.target.value === '' ? null : Number(e.target.value), lng)}
                className="h-11 rounded-sm border border-line-light bg-rail px-3 font-mono text-sm text-rail-ink"
              />
            </label>
            <label className="flex flex-col gap-1 font-body text-sm font-medium text-rail-ink">
              Longitude
              <input
                type="number"
                step="0.00001"
                min={-180}
                max={180}
                value={lng ?? ''}
                onChange={(e) => setLatLng(lat, e.target.value === '' ? null : Number(e.target.value))}
                className="h-11 rounded-sm border border-line-light bg-rail px-3 font-mono text-sm text-rail-ink"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1 font-body text-sm font-medium text-rail-ink">
            Note (optional)
            <textarea
              maxLength={280}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-sm border border-line-light bg-rail px-3 py-2 font-body text-sm text-rail-ink"
            />
          </label>
          <p className="font-mono text-xs text-rail-muted">{note.length} of 280</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex h-11 items-center justify-center rounded-sm border border-rail-ink px-4 font-body text-sm text-rail-ink"
            >
              Back
            </button>
            <button
              ref={sendRef}
              type="button"
              disabled={sending || sentOnce || !online || lat === null || lng === null || !file}
              onClick={openConfirm}
              className="inline-flex h-11 w-full items-center justify-center rounded-sm bg-flare px-4 font-body text-base font-medium text-ground disabled:opacity-50"
            >
              Send report
            </button>
          </div>
          {!online ? (
            <p role="status" className="font-body text-sm text-rail-ink">
              You are offline. You can still read saved figures. Reports need a connection.
            </p>
          ) : null}
        </>
      )}

      {outcome.kind === 'sent' ? (
        <p role="status" className="flex items-center gap-2 font-body text-sm text-rail-ink">
          <IconCheck className="h-5 w-5" aria-hidden />
          Report published. Staff can hide it if it needs review.
        </p>
      ) : null}
      {outcome.kind === 'failed' ? (
        <p role="status" className="flex items-center gap-2 font-body text-sm text-rail-ink">
          <IconAlert className="h-5 w-5" aria-hidden />
          We could not send your report. Your photo is still here. Try again.
        </p>
      ) : null}

      {confirming ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-ground/70 p-4">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-send-title"
            className="w-full max-w-md rounded-sm bg-rail p-6 text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
          >
            <h2
              id="confirm-send-title"
              ref={dialogHeading}
              tabIndex={-1}
              className="font-display text-[28px] leading-[34px]"
            >
              Send this report?
            </h2>
            <p className="mt-2 font-mono text-sm text-rail-muted">
              {lat !== null && lng !== null ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : ''}
            </p>
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Report photo" className="mt-3 max-h-40 w-full rounded-sm object-cover" />
            ) : null}
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => void send()}
                className="inline-flex h-11 items-center justify-center rounded-sm bg-flare px-4 font-body text-base font-medium text-ground"
              >
                Send report
              </button>
              <button
                type="button"
                onClick={cancelConfirm}
                className="inline-flex h-11 items-center justify-center rounded-sm border border-rail-ink px-4 font-body text-base text-rail-ink"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
