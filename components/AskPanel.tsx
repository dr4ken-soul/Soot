'use client';

import { useEffect, useRef, useState } from 'react';
import { IconClock } from './icons';

type Answered = { status: 'answered'; question: string; answer: string; periodsCited: string[] };
type Failed = { status: 'cannot_answer' | 'timeout' | 'error'; question: string; message?: string };
type Entry = (Answered | Failed) & { id: string };

const CANNOT = 'The published figures cannot answer this question.';
const TIMEOUT = 'This is taking longer than expected.';
const ERROR = 'We could not answer right now. Try again.';

/**
 * The Ask panel: one question at a time, answered only from the published
 * figures. Two answers may stack, each labelled with its own question, and a
 * retry is offered after ten seconds of waiting.
 * @param {object} props The years in scope, the shown year, the selected site and the phone close action.
 * @returns {React.ReactNode} The Ask panel.
 */
export function AskPanel({
  defaultYears,
  year,
  siteId,
  onClosePhone,
}: {
  defaultYears: number[];
  year: number;
  siteId: string | null;
  onClosePhone?: () => void;
}) {
  const [question, setQuestion] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [pending, setPending] = useState(false);
  const [retryable, setRetryable] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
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

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      abortRef.current?.abort();
    },
    [],
  );

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q) {
      setFieldError('Enter a question first.');
      inputRef.current?.focus();
      return;
    }
    setFieldError(null);
    setPending(true);
    setRetryable(false);
    const id = crypto.randomUUID();
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    timerRef.current = window.setTimeout(() => {
      timedOut = true;
      setPending(false);
      setRetryable(true);
      setEntries((prev) => [{ id, status: 'timeout' as const, question: q }, ...prev].slice(0, 2));
      controller.abort();
    }, 10_000);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          requestId: id,
          scope: { years: defaultYears, siteIds: siteId ? [siteId] : [] },
        }),
        signal: controller.signal,
      });
      if (timerRef.current) window.clearTimeout(timerRef.current);
      const j = await res.json().catch(() => null);
      if (timedOut) return;
      if (j && j.status === 'answered') {
        setEntries((prev) =>
          [{ id, status: 'answered' as const, question: q, answer: j.answer, periodsCited: j.periodsCited || [] }, ...prev].slice(0, 2),
        );
        setPending(false);
        return;
      }
      const st = j && (j.status === 'cannot_answer' || j.status === 'timeout' || j.status === 'error') ? j.status : 'error';
      setEntries((prev) =>
        [{ id, status: st as Failed['status'], question: q, message: j?.message }, ...prev].slice(0, 2),
      );
      setPending(false);
      setRetryable(st !== 'cannot_answer');
    } catch (err) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (timedOut) return;
      setEntries((prev) => [{ id, status: 'error' as const, question: q, message: ERROR }, ...prev].slice(0, 2));
      setPending(false);
      setRetryable(true);
    }
  };

  return (
    <section aria-labelledby="ask-title" className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <h1 id="ask-title" className="font-display text-[28px] leading-[34px] text-rail-ink">
          Ask about the data.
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
      <p className="font-body text-sm text-rail-muted">
        Answers use the published figures. Each answer shows the years and months it covers.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(question);
        }}
      >
        <label htmlFor="ask-input" className="font-body text-sm font-medium text-rail-ink">
          Your question
        </label>
        <input
          id="ask-input"
          ref={inputRef}
          type="text"
          maxLength={300}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Which site flared most in a given year?"
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? 'ask-field-error' : undefined}
          disabled={pending || !online}
          className="mt-4 w-full rounded-sm border border-line-light bg-rail px-3 py-3 font-body text-base text-rail-ink placeholder:text-rail-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
        />
        {fieldError ? (
          <p id="ask-field-error" role="alert" className="mt-1 font-body text-sm text-rail-ink">
            {fieldError}
          </p>
        ) : null}
        <p className="mt-1 font-mono text-xs text-rail-muted">{question.length} of 300</p>
        <button
          type="submit"
          disabled={pending || !online}
          className="mt-3 inline-flex h-11 items-center rounded-sm bg-rail-ink px-4 font-body text-base text-rail disabled:opacity-50"
        >
          Ask
        </button>
      </form>

      {!online ? (
        <p role="status" className="font-body text-sm text-rail-ink">
          You are offline. You can still read saved figures.
        </p>
      ) : null}

      {pending ? (
        <div role="status" className="flex items-center gap-3">
          <span aria-hidden className="inline-block h-4 w-24 animate-pulse rounded-sm bg-line-light motion-reduce:animate-none" />
          <span className="hidden font-body text-sm text-rail-ink motion-reduce:inline">Loading</span>
          <span className="font-body text-sm text-rail-ink motion-reduce:hidden">Checking the published figures.</span>
        </div>
      ) : null}

      <ul className="flex flex-col gap-4">
        {entries.map((entry) => (
          <li key={entry.id} className="border-t border-line-light pt-3">
            <p className="font-body text-sm font-medium text-rail-muted">{entry.question}</p>
            {entry.status === 'answered' ? (
              <>
                <p className="mt-2 font-body text-base leading-6 text-rail-ink">{entry.answer}</p>
                {entry.periodsCited.length ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {entry.periodsCited.map((p) => (
                      <span key={p} className="rounded-sm border border-line-light px-2 py-1 font-mono text-xs text-rail-ink">
                        {p}
                      </span>
                    ))}
                  </div>
                ) : null}
                <p className="mt-2 font-body text-xs text-rail-muted">Answered from the published figures.</p>
              </>
            ) : (
              <>
                <p role="status" className="mt-2 flex items-start gap-2 font-body text-base leading-6 text-rail-ink">
                  {entry.status === 'timeout' ? (
                    <IconClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                  ) : null}
                  <span>
                    {entry.status === 'cannot_answer'
                      ? CANNOT
                      : entry.status === 'timeout'
                        ? TIMEOUT
                        : entry.message || ERROR}
                  </span>
                </p>
                {retryable && entry.status !== 'cannot_answer' ? (
                  <button
                    type="button"
                    onClick={() => void ask(entry.question)}
                    className="mt-3 inline-flex h-11 items-center rounded-sm border border-rail-ink px-4 font-body text-sm text-rail-ink"
                  >
                    Try again
                  </button>
                ) : null}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
