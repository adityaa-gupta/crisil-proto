import Link from "next/link";

// Hidden in embed mode (?embed=1) via a synchronous CSS rule keyed off
// `id="site-header"` (see the inline script in app/layout.tsx and the
// [data-embed="1"] rule in globals.css) — deliberately NOT gated behind a
// client hook here. A component whose visible output depends on
// useSearchParams() gets deferred out of the static HTML entirely (it has
// to be, since Next can't know the query string at prerender time), which
// would mean this header — and the ~99% of visits that aren't embedded —
// go through a flash of no-header on every load. Always rendering the
// markup and hiding it with plain CSS avoids that regression.
export function SiteHeader({
  indexName,
  asOf,
  countries,
}: {
  indexName: string;
  asOf: string | null;
  countries: { country_id: string; slug: string; name: string }[];
}) {
  return (
    <header id="site-header" className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/" className="font-display text-2xl font-semibold tracking-tight text-ink hover:opacity-80">
            {indexName}
          </Link>
          {asOf && <p className="mt-1 text-sm text-ink-muted">As of {asOf}</p>}
        </div>
        <nav aria-label="Primary" className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
          <Link href="/" className="text-ink-secondary underline-offset-4 hover:text-ink hover:underline">
            Home
          </Link>
          {countries.map((country) => (
            <Link
              key={country.country_id}
              href={`/country/${country.slug}`}
              className="text-ink-secondary underline-offset-4 hover:text-ink hover:underline"
            >
              {country.name}
            </Link>
          ))}
          <Link href="/methodology" className="text-ink-secondary underline-offset-4 hover:text-ink hover:underline">
            Methodology
          </Link>
        </nav>
      </div>
    </header>
  );
}
