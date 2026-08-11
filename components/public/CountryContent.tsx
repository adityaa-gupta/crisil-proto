import Link from "next/link";
import { formatAsOf } from "@/lib/format";
import type { Country, Payload } from "@/lib/schema";
import { PillarCard } from "@/components/public/PillarCard";
import { RadarChart } from "@/components/public/RadarChart";
import { PillarContributionChart } from "@/components/public/PillarContributionChart";

// Shared by the public country page and the admin preview — TECH_SPEC.md
// §3: "Do not fork the rendering code."
export function CountryContent({
  payload,
  country,
  basePath = "",
}: {
  payload: Payload;
  country: Country;
  basePath?: string;
}) {
  const pillars = [...payload.pillars].sort((a, b) => a.display_order - b.display_order);
  const scoreFor = (pillarId: string) =>
    payload.scores.find((s) => s.country_id === country.country_id && s.pillar_id === pillarId);

  const radarData = pillars.map((pillar) => ({
    pillar: pillar.name,
    score: scoreFor(pillar.pillar_id)?.score ?? 0,
  }));

  const otherCountries = payload.countries
    .filter((c) => c.country_id !== country.country_id)
    .sort((a, b) => a.display_order - b.display_order);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">{country.name}</h1>
          <p className="mt-1 text-sm text-ink-muted">As of {formatAsOf(payload.meta.as_of)}</p>
        </div>
        {payload.meta.show_composite && country.composite_score != null && (
          <div className="rounded-xl border border-border bg-surface px-5 py-4 text-right shadow-sm">
            <p className="text-sm text-ink-muted">Composite score</p>
            <p className="font-sans text-3xl font-semibold text-ink">{country.composite_score}</p>
          </div>
        )}
      </div>

      <p className="max-w-3xl leading-relaxed text-ink-secondary">{country.summary}</p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Pillar profile</h2>
          <div className="mt-4">
            <RadarChart data={radarData} scoreMax={payload.meta.score_max} />
          </div>
        </div>

        {payload.meta.show_composite && (
          <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Composite breakdown</h2>
            <div className="mt-4">
              <PillarContributionChart payload={payload} countryId={country.country_id} />
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {pillars.map((pillar) => (
          <PillarCard key={pillar.pillar_id} pillar={pillar} score={scoreFor(pillar.pillar_id)} bands={payload.meta.score_bands} />
        ))}
      </div>

      {otherCountries.length > 0 && (
        <div className="border-t border-border pt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Other countries</h2>
          <div className="mt-3 flex flex-wrap gap-4">
            {otherCountries.map((c) => (
              <Link
                key={c.country_id}
                href={`${basePath}/country/${c.slug}`}
                className="font-medium text-focus underline underline-offset-2"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
