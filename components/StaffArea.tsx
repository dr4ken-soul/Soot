'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useFocusTrap } from './useFocusTrap';

type Report = {
  id: string;
  photo_path: string;
  lat: number;
  lng: number;
  note: string | null;
  classification: string | null;
  submitted_at: string;
  label: string | null;
  state: string;
  photoUrl?: string | null;
};

type Mode = 'choose' | 'create' | 'signin' | 'forgot';

function cooldownKey(email: string) {
  return `soot-link-sent:${email.trim().toLowerCase()}`;
}

function useCooldown(email: string) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const read = () => {
      const raw = window.localStorage.getItem(cooldownKey(email));
      if (!raw) return 0;
      const left = Math.ceil((Number(raw) - Date.now()) / 1000);
      return left > 0 ? left : 0;
    };
    setSecs(read());
    const t = window.setInterval(() => setSecs(read()), 500);
    return () => window.clearInterval(t);
  }, [email]);
  const start = useCallback(() => {
    const until = Date.now() + 60_000;
    window.localStorage.setItem(cooldownKey(email), String(until));
    setSecs(60);
  }, [email]);
  return { secs, start };
}

export default function StaffArea() {
  const [status, setStatus] = useState<'loading' | 'signedOut' | 'noStaff' | 'staff' | 'unconfigured'>('loading');
  const [email, setEmail] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('choose');
  const [formEmail, setFormEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  const [reports, setReports] = useState<Report[] | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [hiding, setHiding] = useState(false);
  const [hideOutcome, setHideOutcome] = useState<string | null>(null);
  const dialogCloseRef = useRef<HTMLButtonElement>(null);
  const hideDialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const chooseNewRef = useRef<HTMLButtonElement>(null);
  const cooldown = useCooldown(formEmail);

  const supabase = useCallback(() => supabaseBrowser(), []);

  const check = useCallback(async () => {
    try {
      const res = await fetch('/api/staff/me', { cache: 'no-store' });
      const j = await res.json();
      if (!j.signedIn) {
        setStatus('signedOut');
        setEmail(null);
      } else {
        setEmail(j.email ?? null);
        setStatus(j.staff ? 'staff' : 'noStaff');
      }
    } catch {
      setStatus('signedOut');
    }
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const err = url.searchParams.get('error');
    if (err === 'link') {
      setError('This link has expired. Request a new one.');
      setMode('create');
    }
    const sb = supabaseBrowser();
    if (!sb) {
      setStatus('unconfigured');
      return;
    }
    void check();
    const { data: sub } = sb.auth.onAuthStateChange(() => {
      void check();
    });
    return () => sub.subscription.unsubscribe();
  }, [check]);

  const loadReports = useCallback(async () => {
    const res = await fetch('/api/staff/hide', { cache: 'no-store' });
    if (res.status === 403) {
      setStatus('noStaff');
      return;
    }
    const j = await res.json().catch(() => null);
    setReports(Array.isArray(j?.reports) ? j.reports : []);
  }, []);

  useEffect(() => {
    if (status === 'staff') void loadReports();
  }, [status, loadReports]);

  useEffect(() => {
    if (confirmId) {
      hideOutcome && setHideOutcome(null);
      dialogCloseRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmId]);

  const closeConfirm = useCallback(() => {
    setConfirmId(null);
    openerRef.current?.focus();
  }, []);
  useFocusTrap(confirmId !== null, hideDialogRef, closeConfirm);

  // Escape in the signed-out dialog returns to the two choices, with focus back
  // on the control that opened the form (gate G1).
  useEffect(() => {
    if (status !== 'signedOut' || mode === 'choose') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMode('choose');
      setError(null);
      setMessage(null);
      requestAnimationFrame(() => chooseNewRef.current?.focus());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, mode]);

  const createAccount = async () => {
    setError(null);
    if (!formEmail.trim() || password.length < 8) {
      setError('Enter your email and a password of at least 8 characters.');
      return;
    }
    const sb = supabase();
    if (!sb) return;
    setBusy(true);
    const { error: err } = await sb.auth.signUp({
      email: formEmail.trim(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/staff` },
    });
    setBusy(false);
    if (err) {
      setError(err.message.includes('already') ? 'Email or password is not right.' : 'We could not create the account. Try again.');
      return;
    }
    cooldown.start();
    setAwaitingConfirm(true);
  };

  const signIn = async () => {
    const sb = supabase();
    if (!sb) return;
    setError(null);
    setBusy(true);
    const { data, error: err } = await sb.auth.signInWithPassword({
      email: formEmail.trim(),
      password,
    });
    setBusy(false);
    if (err) {
      const m = err.message.toLowerCase();
      if (m.includes('confirm')) {
        setError('Confirm your email first. We can send another link.');
        setAwaitingConfirm(true);
      } else {
        setError('Email or password is not right.');
      }
      return;
    }
    if (data.user) {
      setPassword('');
      void check();
    }
  };

  const sendLink = async (kind: 'signup' | 'reset') => {
    if (cooldown.secs > 0) return;
    if (!formEmail.trim()) {
      setError('Enter your email first.');
      return;
    }
    const sb = supabase();
    if (!sb) return;
    setError(null);
    setBusy(true);
    const opts = { emailRedirectTo: `${window.location.origin}/auth/callback?next=/staff` };
    const { error: err } =
      kind === 'signup'
        ? await sb.auth.resend({ type: 'signup', email: formEmail.trim(), options: opts })
        : await sb.auth.resetPasswordForEmail(formEmail.trim(), {
            redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
          });
    setBusy(false);
    if (err) {
      setError(err.message.toLowerCase().includes('rate') || err.message.includes('seconds') ? 'You can request another link in 60 seconds.' : 'We could not send a link. Try again.');
      return;
    }
    cooldown.start();
    setMessage(kind === 'signup' ? 'A new link is on its way.' : 'If an account exists for this email, a reset link is on its way.');
  };

  const hideReport = async (id: string) => {
    if (hiding) return;
    setHiding(true);
    try {
      const res = await fetch('/api/staff/hide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const j = await res.json().catch(() => null);
      if (res.ok && j?.status === 'hidden') {
        setReports((prev) => (prev ? prev.map((r) => (r.id === id ? { ...r, state: 'hidden' } : r)) : prev));
        setConfirmId(null);
        setHideOutcome('Report hidden. Its photo has been deleted.');
      } else {
        setConfirmId(null);
        setHideOutcome('We could not delete the photo. The report is still published. Try again.');
      }
    } catch {
      setConfirmId(null);
      setHideOutcome('We could not delete the photo. The report is still published. Try again.');
    } finally {
      setHiding(false);
    }
  };

  if (status === 'loading') {
    return (
      <section className="p-6">
        <p role="status" className="font-body text-sm text-rail-muted">
          Checking your account.
        </p>
      </section>
    );
  }

  if (status === 'unconfigured') {
    return (
      <section className="p-6">
        <h1 className="font-display text-[28px] leading-[34px] text-rail-ink">Staff</h1>
        <p role="status" className="mt-4 font-body text-base leading-6 text-rail-ink">
          The account service is not configured on this deployment.
        </p>
      </section>
    );
  }

  if (status === 'noStaff') {
    return (
      <section className="p-6">
        <h1 className="font-display text-[28px] leading-[34px] text-rail-ink">Staff</h1>
        <p role="status" className="mt-4 font-body text-base leading-6 text-rail-ink">
          Your account does not have staff access.
        </p>
        <button
          type="button"
          onClick={() => void supabase()?.auth.signOut().then(() => check())}
          className="mt-4 inline-flex h-11 items-center rounded-sm border border-rail-ink px-4 font-body text-sm text-rail-ink"
        >
          Sign out
        </button>
      </section>
    );
  }

  if (status === 'staff') {
    return (
      <section className="p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-display text-[28px] leading-[34px] text-rail-ink">Staff</h1>
          <button
            type="button"
            onClick={() => void supabase()?.auth.signOut().then(() => check())}
            className="inline-flex h-11 items-center px-2 font-body text-sm underline underline-offset-2 text-rail-ink"
          >
            Sign out
          </button>
        </div>
        <p className="mt-1 font-mono text-xs text-rail-muted">{email}</p>

        {hideOutcome ? (
          <p role="status" className="mt-4 border border-line-light p-3 font-body text-sm text-rail-ink">
            {hideOutcome}
          </p>
        ) : null}

        {reports === null ? (
          <p role="status" className="mt-4 font-body text-sm text-rail-muted">
            Loading reports.
          </p>
        ) : reports.length === 0 ? (
          <p className="mt-4 font-body text-base text-rail-ink">No reports yet.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {reports.map((r) => (
              <li key={r.id} className="border border-line-light p-4">
                <div className="flex gap-4">
                  {r.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.photoUrl} alt="Report photo" className="h-20 w-20 shrink-0 rounded-sm object-cover" />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-sm border border-line-light font-mono text-xs text-rail-muted">
                      No photo
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm text-rail-ink">
                      {Number(r.lat).toFixed(5)}, {Number(r.lng).toFixed(5)}
                    </p>
                    <p className="mt-1 font-body text-sm text-rail-ink">
                      {r.label || 'Resident report'}
                      {r.classification ? ` · ${r.classification}` : ''}
                    </p>
                    <p className="mt-1 font-mono text-xs text-rail-muted">
                      {new Date(r.submitted_at).toISOString().replace('T', ' ').slice(0, 16)} UTC
                    </p>
                    <p className="mt-1 font-body text-xs text-rail-muted">State: {r.state}</p>
                  </div>
                </div>
                {r.note ? <p className="mt-2 font-body text-sm text-rail-ink">{r.note}</p> : null}
                {r.state === 'published' ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      openerRef.current = e.currentTarget;
                      setConfirmId(r.id);
                    }}
                    className="mt-3 inline-flex h-11 items-center rounded-sm border border-rail-ink px-4 font-body text-sm text-rail-ink"
                  >
                    Hide report
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {confirmId ? (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-ground/70 p-4">
            <div
              ref={hideDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="hide-title"
              className="w-full max-w-md rounded-sm bg-rail p-6 text-rail-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
            >
              <h2 id="hide-title" className="font-display text-[28px] leading-[34px]">
                Hide this report?
              </h2>
              <p className="mt-2 font-body text-base text-rail-ink">Its photo will be deleted.</p>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  disabled={hiding}
                  onClick={() => void hideReport(confirmId)}
                  className="inline-flex h-11 items-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail disabled:opacity-50"
                >
                  Hide report
                </button>
                <button
                  ref={dialogCloseRef}
                  type="button"
                  onClick={() => {
                    setConfirmId(null);
                    openerRef.current?.focus();
                  }}
                  className="inline-flex h-11 items-center rounded-sm border border-rail-ink px-4 font-body text-base text-rail-ink"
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

  // Signed out: the two-choice dialog.
  return (
    <section className="p-6">
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="signin-title"
        className="max-w-md rounded-sm border border-line-light p-6"
      >
        <h1 id="signin-title" className="font-display text-[28px] leading-[34px] text-rail-ink">
          Sign in to the staff area
        </h1>
        <p className="mt-2 font-body text-base leading-6 text-rail-muted">
          Are you new here, or do you already have an account?
        </p>

        {mode === 'choose' ? (
          <div className="mt-4 flex flex-col gap-3">
            <button
              ref={chooseNewRef}
              type="button"
              onClick={() => {
                setMode('create');
                setError(null);
                setMessage(null);
              }}
              className="inline-flex h-11 w-full items-center justify-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail"
            >
              I&rsquo;m new: create account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setMessage(null);
              }}
              className="inline-flex h-11 w-full items-center justify-center rounded-sm border border-rail-ink px-4 font-body text-base text-rail-ink"
            >
              I have an account: sign in
            </button>
          </div>
        ) : null}

        {mode === 'create' || mode === 'signin' ? (
          <form
            className="mt-4 flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void (mode === 'create' ? createAccount() : signIn());
            }}
          >
            <label className="flex flex-col gap-1 font-body text-sm font-medium text-rail-ink">
              Email
              <input
                type="email"
                autoComplete="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="h-11 rounded-sm border border-line-light bg-rail px-3 font-body text-base text-rail-ink"
              />
            </label>
            <label className="flex flex-col gap-1 font-body text-sm font-medium text-rail-ink">
              {mode === 'create' ? 'Password (at least 8 characters)' : 'Password'}
              <input
                type="password"
                autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
                required
                minLength={mode === 'create' ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-sm border border-line-light bg-rail px-3 font-body text-base text-rail-ink"
              />
            </label>
            {error ? (
              <p role="alert" className="font-body text-sm text-rail-ink">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 items-center justify-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail disabled:opacity-50"
            >
              {mode === 'create' ? 'Create account' : 'Sign in'}
            </button>
            {mode === 'signin' ? (
              <>
                {awaitingConfirm ? (
                  <button
                    type="button"
                    disabled={busy || cooldown.secs > 0}
                    onClick={() => void sendLink('signup')}
                    className="inline-flex h-11 items-center px-2 font-body text-sm underline underline-offset-2 text-rail-ink disabled:opacity-50"
                  >
                    {cooldown.secs > 0
                      ? `You can request another link in ${cooldown.secs} seconds.`
                      : 'Send a new link'}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError(null);
                    setMessage(null);
                  }}
                  className="inline-flex h-11 items-center px-2 font-body text-sm underline underline-offset-2 text-rail-ink"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setMessage(null);
                }}
                className="inline-flex h-11 items-center px-2 font-body text-sm underline underline-offset-2 text-rail-ink"
              >
                Back to sign in
              </button>
            )}
          </form>
        ) : null}

        {mode === 'forgot' ? (
          <form
            className="mt-4 flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void sendLink('reset');
            }}
          >
            <label className="flex flex-col gap-1 font-body text-sm font-medium text-rail-ink">
              Email
              <input
                type="email"
                autoComplete="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="h-11 rounded-sm border border-line-light bg-rail px-3 font-body text-base text-rail-ink"
              />
            </label>
            {error ? (
              <p role="alert" className="font-body text-sm text-rail-ink">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 items-center justify-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail disabled:opacity-50"
            >
              Send reset link
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setMessage(null);
              }}
              className="inline-flex h-11 items-center px-2 font-body text-sm underline underline-offset-2 text-rail-ink"
            >
              Back to sign in
            </button>
          </form>
        ) : null}

        {awaitingConfirm && mode === 'create' ? (
          <div className="mt-4 flex flex-col gap-2">
            <p role="status" className="font-body text-base leading-6 text-rail-ink">
              Check your email to confirm your account. Tap the link in the email, then come back here.
            </p>
            <button
              type="button"
              disabled={busy || cooldown.secs > 0}
              onClick={() => void sendLink('signup')}
              className="inline-flex h-11 items-center px-2 font-body text-sm underline underline-offset-2 text-rail-ink disabled:opacity-50"
            >
              {cooldown.secs > 0
                ? `You can request another link in ${cooldown.secs} seconds.`
                : 'Send a new link'}
            </button>
          </div>
        ) : null}

        {message ? (
          <p role="status" className="mt-4 font-body text-sm text-rail-ink">
            {message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
