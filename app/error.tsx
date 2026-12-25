"use client";

export default function Error({ error }: { error: Error }) {
  return (
    <p className="flex min-h-dvh items-center justify-center font-body text-sm text-rail-muted">
      This part of the page could not load.
    </p>
  );
}
