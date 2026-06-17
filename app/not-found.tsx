import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="text-sm font-black uppercase tracking-widest text-coral">
        404
      </p>
      <h1 className="mt-4 text-4xl font-black tracking-tight">
        We could not find that class.
      </h1>
      <p className="mt-4 text-black/55">
        It may have been removed, cancelled, or the link may be incorrect.
      </p>
      <Link
        className="mt-8 inline-block rounded-2xl bg-ink px-6 py-3 font-bold text-white"
        href="/"
      >
        View upcoming classes
      </Link>
    </main>
  );
}
