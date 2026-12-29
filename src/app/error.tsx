"use client";

import Link from "next/link";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-serif text-3xl text-neutral-950">Something went wrong</h1>
      <p className="text-neutral-500">
        An unexpected error occurred. Please try again — if the problem keeps happening,
        contact support and we&apos;ll take care of it.
      </p>
      <div className="flex gap-2">
        <button
          onClick={reset}
          className="rounded-xl bg-neutral-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-neutral-100"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
