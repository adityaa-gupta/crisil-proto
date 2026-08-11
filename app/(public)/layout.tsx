import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedSnapshot } from "@/lib/snapshots";
import { formatAsOf } from "@/lib/format";
import { Banner } from "@/components/public/Banner";

// TECH_SPEC.md §9: while data is placeholder, noindex the whole site.
const showSampleBanner = process.env.SHOW_SAMPLE_DATA_BANNER === "true";

export const metadata: Metadata = showSampleBanner ? { robots: { index: false, follow: false } } : {};

export default async function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const snapshot = await getPublishedSnapshot();
  const payload = snapshot?.payload;
  const countries = payload
    ? [...payload.countries].sort((a, b) => a.display_order - b.display_order)
    : [];

  return (
    <>
      {showSampleBanner && <Banner />}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link href="/" className="font-display text-2xl font-semibold tracking-tight text-ink hover:opacity-80">
              {payload?.meta.index_name ?? "Country Index Dashboard"}
            </Link>
            {payload && <p className="mt-1 text-sm text-ink-muted">As of {formatAsOf(payload.meta.as_of)}</p>}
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
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm leading-relaxed text-ink-muted">
          {payload?.meta.disclaimer ?? "This index has not been published yet."}
        </div>
      </footer>
    </>
  );
}
