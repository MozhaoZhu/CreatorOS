import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-black/5 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-black tracking-tight text-ink">
          CreatorOS
        </Link>
        <nav className="flex items-center gap-6 text-sm font-semibold">
          <Link className="transition hover:text-coral" href="/">
            Classes
          </Link>
          <Link className="transition hover:text-coral" href="/passes">
            Passes
          </Link>
          <Link className="transition hover:text-coral" href="/account">
            Account
          </Link>
          <Link
            className="rounded-full bg-ink px-4 py-2 text-white transition hover:bg-plum"
            href="/admin"
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
