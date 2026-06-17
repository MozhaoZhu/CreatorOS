"use client";

import Link from "next/link";

export default function AdminError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="text-sm font-black uppercase tracking-widest text-coral">
        Admin error
      </p>
      <h1 className="mt-4 text-4xl font-black tracking-tight">
        Something went wrong.
      </h1>
      <p className="mt-4 rounded-3xl bg-white p-5 text-left text-black/60 shadow-card">
        {error.message || "Please check the form values and try again."}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <button
          className="rounded-2xl bg-ink px-6 py-3 font-bold text-white"
          onClick={reset}
          type="button"
        >
          Try again
        </button>
        <Link
          className="rounded-2xl border border-black/10 px-6 py-3 font-bold"
          href="/admin"
        >
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
