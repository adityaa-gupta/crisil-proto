"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RechartsRadarChart,
  ResponsiveContainer,
} from "recharts";

type RadarDatum = { pillar: string; score: number };

// FLOW.md: "Provide a data table alternative for screen readers." The chart
// is hidden from assistive tech (it is a redundant, decorative rendering of
// the same numbers) and a visually-hidden table carries the real content.
export function RadarChart({ data, scoreMax }: { data: RadarDatum[]; scoreMax: number }) {
  return (
    <div>
      <div aria-hidden="true" className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RechartsRadarChart data={data} outerRadius="75%">
            <PolarGrid stroke="var(--color-border)" />
            <PolarAngleAxis dataKey="pillar" tick={{ fill: "var(--color-ink-secondary)", fontSize: 12 }} />
            <PolarRadiusAxis angle={90} domain={[0, scoreMax]} tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} />
            <Radar dataKey="score" stroke="#184f95" fill="#184f95" fillOpacity={0.25} isAnimationActive={false} />
          </RechartsRadarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Pillar scores</caption>
        <thead>
          <tr>
            <th scope="col">Pillar</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.pillar}>
              <th scope="row">{d.pillar}</th>
              <td>{d.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
