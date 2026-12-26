'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const [ready, setReady] = useState<'checking' | 'ready' | 'expired'>('checking');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const sb = supabaseBrowser();
    if (!sb) {
      setReady('expired');
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setReady(data.session ? 'ready' : 'expired');
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (session) setReady('ready');
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const save = async () => {
    setError(null);
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    const sb = supabaseBrowser();
    if (!sb) {
      setError('This link has expired. Request a new one.');
      return;
    }
    setBusy(true);
    const { error: err } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError('This link has expired. Request a new one.');
      return;
    }
    setDone(true);
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-prose flex-col justify-center bg-rail px-6 py-16 text-rail-ink">
      <div className="max-w-md rounded-sm border border-line-light p-6">
        <h1 className="font-display text-[28px] leading-[34px] text-rail-ink">Set a new password</h1>

        {ready === 'checking' ? (
          <p role="status" className="mt-4 font-body text-sm text-rail-muted">
            Checking the link.
          </p>
        ) : null}

        {ready === 'expired' ? (
          <div className="mt-4 flex flex-col gap-3">
            <p role="alert" className="font-body text-base leading-6 text-rail-ink">
              This link has expired. Request a new one.
            </p>
            <a
              href="/staff"
              className="inline-flex h-11 w-fit items-center rounded-sm border border-rail-ink px-4 font-body text-sm text-rail-ink"
            >
              Request a new link
            </a>
          </div>
        ) : null}

        {ready === 'ready' && !done ? (
          <form
            className="mt-4 flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <label className="flex flex-col gap-1 font-body text-sm font-medium text-rail-ink">
              New password (at least 8 characters)
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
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
              Save new password
            </button>
          </form>
        ) : null}

        {done ? (
          <div className="mt-4 flex flex-col gap-3">
            <p role="status" className="font-body text-base leading-6 text-rail-ink">
              Your password is saved. You can sign in now.
            </p>
            <a
              href="/staff"
              className="inline-flex h-11 w-fit items-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail"
            >
              Go to sign in
            </a>
          </div>
        ) : null}
      </div>
    </main>
  );
}
