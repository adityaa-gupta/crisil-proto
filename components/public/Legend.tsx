import { colorForBand } from "@/lib/bands";
import type { ScoreBand } from "@/lib/schema";

export function Legend({ bands }: { bands: ScoreBand[] }) {
  const sorted = [...bands].sort((a, b) => a.min - b.min);
  return (
    <div role="list" aria-label="Score band legend" className="flex flex-wrap gap-2">
      {sorted.map((band) => (
        <div
          key={band.label}
          role="listitem"
          className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: colorForBand(band, sorted) }}
          />
          <span className="font-medium text-ink">{band.label}</span>
          <span className="text-ink-muted">
            {band.min}–{band.max}
          </span>
        </div>
      ))}
    </div>
  );
}
