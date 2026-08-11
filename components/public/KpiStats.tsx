import type { Payload } from "@/lib/schema";

function averageScoreFor(payload: Payload, countryId: string): number {
  const scores = payload.scores.filter((s) => s.country_id === countryId).map((s) => s.score);
  return scores.reduce((sum, s) => sum + s, 0) / scores.length;
}

// Three real, data-driven headline numbers — not a chart, because a chart
// needs a form that fits the data (see components/public/RadarChart.tsx for
// where a chart form actually fits). A stat tile is the right form for "one
// number the viewer should see first".
export function KpiStats({ payload }: { payload: Payload }) {
  const countryCount = payload.countries.length;

  const overallAverage =
    payload.scores.reduce((sum, s) => sum + s.score, 0) / Math.max(payload.scores.length, 1);

  const ranked = [...payload.countries].sort((a, b) => {
    const scoreOf = (c: typeof a) => (payload.meta.show_composite && c.composite_score != null ? c.composite_score : averageScoreFor(payload, c.country_id));
    return scoreOf(b) - scoreOf(a);
  });
  const topCountry = ranked[0];
  const topScore =
    topCountry && payload.meta.show_composite && topCountry.composite_score != null
      ? topCountry.composite_score
      : topCountry
        ? averageScoreFor(payload, topCountry.country_id)
        : undefined;

  const tiles = [
    { label: "Countries assessed", value: String(countryCount) },
    { label: "Average score", value: overallAverage.toFixed(1) },
    ...(topCountry && topScore !== undefined
      ? [{ label: "Top performer", value: topCountry.name, sub: topScore.toFixed(1) }]
      : []),
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-xl border border-border bg-surface p-5 shadow-sm">
          <p className="text-sm text-ink-muted">{tile.label}</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="font-sans text-3xl font-semibold text-ink">{tile.value}</span>
            {"sub" in tile && tile.sub && <span className="text-sm text-ink-muted">score {tile.sub}</span>}
          </p>
        </div>
      ))}
    </div>
  );
}
