"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import type { Payload, Score } from "@/lib/schema";

// Fixed-order categorical palette (never cycled) — identity colour for each
// pillar slice, distinct from the sequential band ramp used elsewhere.
const CATEGORICAL_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"];

// A pie chart is the right form here — each pillar's weighted point
// contribution genuinely sums to the composite score, so slices are a real
// part of a whole. (A pie of raw 0-100 scores would not be, since those
// aren't parts of anything — see BandDistributionChart for that case
// instead.)
export function PillarContributionChart({
  payload,
  countryId,
}: {
  payload: Payload;
  countryId: string;
}) {
  const pillars = [...payload.pillars].sort((a, b) => a.display_order - b.display_order);
  const scoreFor = (pillarId: string): Score | undefined =>
    payload.scores.find((s) => s.country_id === countryId && s.pillar_id === pillarId);

  const allWeighted = pillars.every((p) => p.weight != null && p.weight > 0);
  const totalWeight = allWeighted ? pillars.reduce((sum, p) => sum + (p.weight as number), 0) : pillars.length;

  const data = pillars
    .map((pillar, i) => {
      const score = scoreFor(pillar.pillar_id);
      if (!score) return null;
      const weight = allWeighted ? (pillar.weight as number) : 1;
      return {
        name: pillar.name,
        contribution: (weight / totalWeight) * score.score,
        color: CATEGORICAL_COLORS[i % CATEGORICAL_COLORS.length],
      };
    })
    .filter((d): d is NonNullable<typeof d> => d !== null);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div aria-hidden="true" className="h-56 w-56 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="contribution" nameKey="name" innerRadius="55%" outerRadius="90%" isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} stroke="var(--color-surface)" strokeWidth={2} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full">
        <ul className="space-y-1.5 text-sm">
          {data.map((d) => (
            <li key={d.name} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-ink-secondary">
                <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name}
              </span>
              <span className="font-medium tabular-nums text-ink">{d.contribution.toFixed(1)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-ink-muted">
          Each pillar&apos;s {allWeighted ? "weighted" : "equal-weighted"} contribution to the composite score.
        </p>
      </div>
    </div>
  );
}
