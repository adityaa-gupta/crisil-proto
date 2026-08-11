import Link from "next/link";
import { bandFor } from "@/lib/bands";
import type { Payload } from "@/lib/schema";
import { ScoreBadge } from "@/components/ui/ScoreBadge";

// FLOW.md: "Must degrade to a readable stacked layout on narrow viewports. A
// five-column table does not work at 320px — switch to one card per country
// with its five pillars listed." Both layouts render; only one is visible at
// a given width (Tailwind's `hidden`/`md:hidden` remove the other from the
// accessibility tree too, so nothing is announced twice).
// basePath lets the same component render inside admin preview
// (/admin/preview/[version]) without its links jumping out to the real
// public site — TECH_SPEC.md §3: "reuse the public page components... do
// not fork the rendering code."
export function ScoreMatrix({ payload, basePath = "" }: { payload: Payload; basePath?: string }) {
  const countries = [...payload.countries].sort((a, b) => a.display_order - b.display_order);
  const pillars = [...payload.pillars].sort((a, b) => a.display_order - b.display_order);
  const bands = payload.meta.score_bands;
  // basePath is the exact landing-page path already ("" for public root,
  // "/admin/preview/4" for a preview) — don't add another slash before it.
  const homeHref = basePath || "/";

  function scoreFor(countryId: string, pillarId: string) {
    return payload.scores.find((s) => s.country_id === countryId && s.pillar_id === pillarId);
  }

  return (
    <div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-separate border-spacing-0">
          <caption className="sr-only">{payload.meta.index_name} — scores by country and pillar</caption>
          <thead>
            <tr className="bg-page">
              <th scope="col" className="rounded-tl-lg border-b border-border p-4 text-left font-display text-sm font-semibold text-ink">
                Country
              </th>
              {pillars.map((pillar) => (
                <th
                  key={pillar.pillar_id}
                  scope="col"
                  className="border-b border-border p-4 text-left font-display text-sm font-semibold text-ink"
                >
                  {pillar.name}
                </th>
              ))}
              {payload.meta.show_composite && (
                <th scope="col" className="rounded-tr-lg border-b border-border p-4 text-left font-display text-sm font-semibold text-ink">
                  Composite
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {countries.map((country, i) => (
              <tr key={country.country_id} className="group transition-colors hover:bg-page/60">
                <th
                  scope="row"
                  className={`p-4 text-left font-normal ${i < countries.length - 1 ? "border-b border-border" : ""}`}
                >
                  <Link href={`${basePath}/country/${country.slug}`} className="font-display font-semibold text-ink group-hover:underline">
                    {country.name}
                  </Link>
                </th>
                {pillars.map((pillar) => {
                  const score = scoreFor(country.country_id, pillar.pillar_id);
                  const band = score ? bandFor(score.score, bands) : undefined;
                  return (
                    <td
                      key={pillar.pillar_id}
                      className={`p-2 ${i < countries.length - 1 ? "border-b border-border" : ""}`}
                    >
                      {score && band ? (
                        <Link
                          href={`${homeHref}?country=${country.country_id}&pillar=${pillar.pillar_id}`}
                          scroll={false}
                          className="block rounded-md p-2 transition-colors hover:bg-surface"
                        >
                          <ScoreBadge score={score.score} band={band} bands={bands} />
                        </Link>
                      ) : (
                        <span className="block p-2 text-ink-muted">—</span>
                      )}
                    </td>
                  );
                })}
                {payload.meta.show_composite && (
                  <td
                    className={`p-4 font-display text-lg font-semibold tabular-nums text-ink ${i < countries.length - 1 ? "border-b border-border" : ""}`}
                  >
                    {country.composite_score ?? "—"}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-4 md:hidden">
        {countries.map((country) => (
          <div key={country.country_id} className="rounded-lg border border-border bg-surface p-4">
            <Link href={`${basePath}/country/${country.slug}`} className="font-display text-lg font-semibold text-ink hover:underline">
              {country.name}
            </Link>
            {payload.meta.show_composite && country.composite_score != null && (
              <p className="mt-1 text-sm text-ink-secondary">
                Composite: <span className="font-semibold tabular-nums text-ink">{country.composite_score}</span>
              </p>
            )}
            <ul className="mt-3 space-y-2">
              {pillars.map((pillar) => {
                const score = scoreFor(country.country_id, pillar.pillar_id);
                const band = score ? bandFor(score.score, bands) : undefined;
                return (
                  <li key={pillar.pillar_id} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-ink-secondary">{pillar.name}</span>
                    {score && band ? (
                      <Link href={`${homeHref}?country=${country.country_id}&pillar=${pillar.pillar_id}`} scroll={false}>
                        <ScoreBadge score={score.score} band={band} bands={bands} />
                      </Link>
                    ) : (
                      <span className="text-ink-muted">—</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
