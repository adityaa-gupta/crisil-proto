"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { colorForBand } from "@/lib/bands";
import type { Payload } from "@/lib/schema";

// A histogram is the right form here: it counts how many of the 15 scores
// fall into each band — a real distribution, not decoration. Colours reuse
// the same validated band ramp as the legend, so this reinforces it rather
// than introducing a new palette.
export function BandDistributionChart({ payload }: { payload: Payload }) {
  const bands = [...payload.meta.score_bands].sort((a, b) => a.min - b.min);
  const data = bands.map((band) => ({
    label: band.label,
    count: payload.scores.filter((s) => s.score >= band.min && s.score <= band.max).length,
    color: colorForBand(band, bands),
  }));

  return (
    <div>
      <div aria-hidden="true" className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-border)" />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--color-ink-secondary)", fontSize: 12 }}
              axisLine={{ stroke: "var(--color-border)" }}
              tickLine={false}
            />
            <YAxis allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} width={24} />
            <Bar dataKey="count" isAnimationActive={false} radius={[4, 4, 0, 0]}>
              <LabelList dataKey="count" position="top" style={{ fill: "var(--color-ink)", fontSize: 12, fontWeight: 600 }} />
              {data.map((d) => (
                <Cell key={d.label} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Number of scores in each band</caption>
        <thead>
          <tr>
            <th scope="col">Band</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
