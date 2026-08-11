import Link from "next/link";
import { formatAsOf } from "@/lib/format";
import type { Payload } from "@/lib/schema";
import { PublishDialog } from "./PublishDialog";
import type { Diff, RationaleDiff } from "./DiffView";

// FLOW.md §2: "A banner across the top states which version is being
// previewed and that it is not live." Reuses the public chrome's shape
// (header/nav/footer) but points every link back into preview space via
// basePath, and swaps the admin sign-out bar for the publish action.
export function PreviewChrome({
  version,
  payload,
  diff,
  rationaleDiffs,
  children,
}: {
  version: number;
  payload: Payload;
  diff: Diff | "first_publish";
  rationaleDiffs: RationaleDiff[];
  children: React.ReactNode;
}) {
  const basePath = `/admin/preview/${version}`;
  const countries = [...payload.countries].sort((a, b) => a.display_order - b.display_order);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-focus px-4 py-2 text-white">
        <p className="text-sm font-medium">Previewing version {version} — not live.</p>
        <PublishDialog version={version} diff={diff} rationaleDiffs={rationaleDiffs} />
      </div>

      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href={basePath} className="font-display text-lg font-semibold text-ink hover:underline">
              {payload.meta.index_name}
            </Link>
            <p className="text-sm text-ink-muted">As of {formatAsOf(payload.meta.as_of)}</p>
          </div>
          <nav aria-label="Preview" className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
            <Link href={basePath} className="text-ink hover:underline">
              Home
            </Link>
            {countries.map((country) => (
              <Link key={country.country_id} href={`${basePath}/country/${country.slug}`} className="text-ink hover:underline">
                {country.name}
              </Link>
            ))}
            <Link href={`${basePath}/methodology`} className="text-ink hover:underline">
              Methodology
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-ink-muted">{payload.meta.disclaimer}</div>
      </footer>
    </div>
  );
}
