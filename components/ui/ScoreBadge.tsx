import { colorForBand } from "@/lib/bands";
import type { ScoreBand } from "@/lib/schema";

// CONTEXT.md §7: "Score must never be communicated by colour alone — always
// pair the band colour with the numeral and a text label." The colour lives
// on a decorative swatch, never behind text — a band's ramp step can land
// anywhere from very light to very dark, and there's no single text colour
// that stays AA-safe against every step, so text always sits on the normal
// page surface instead.
export function ScoreBadge({
  score,
  band,
  bands,
  size = "sm",
}: {
  score: number;
  band: ScoreBand;
  bands: ScoreBand[];
  size?: "sm" | "lg";
}) {
  const color = colorForBand(band, bands);
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className={size === "lg" ? "inline-block h-4 w-4 shrink-0 rounded-full" : "inline-block h-2.5 w-2.5 shrink-0 rounded-full"}
        style={{ backgroundColor: color }}
      />
      <span
        className={
          size === "lg"
            ? "font-display text-3xl font-semibold tabular-nums text-ink"
            : "font-display text-lg font-semibold tabular-nums text-ink"
        }
      >
        {score}
      </span>
      <span className="text-sm text-ink-secondary">{band.label}</span>
    </span>
  );
}
