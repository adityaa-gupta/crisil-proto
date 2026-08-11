import type { ScoreBand } from "./schema";

// score_bands format: "0-39:Limited;40-59:Developing;...". DATA_MODEL.md
// requires bands to "cover the full range without gaps or overlaps" but
// doesn't say how to define adjacency for non-integer boundaries. The one
// concrete example given uses whole-number, contiguous ranges (39 -> 40,
// 59 -> 60, ...), so boundaries are treated as integers and "no gap" means
// the next band's min is exactly the previous band's max + 1. A non-integer
// score that falls between two bands under this scheme has no band — that
// surfaces as a per-score content error rather than being silently absorbed.
const BAND_SEGMENT_PATTERN = /^\s*(-?\d+)\s*-\s*(-?\d+)\s*:\s*(.+?)\s*$/;

export type ParseScoreBandsResult = { ok: true; bands: ScoreBand[] } | { ok: false; error: string };

export function parseScoreBands(raw: string): ParseScoreBandsResult {
  const segments = raw
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (segments.length === 0) {
    return {
      ok: false,
      error: 'score_bands is empty — expected a format like "0-39:Limited;40-59:Developing"',
    };
  }

  const bands: ScoreBand[] = [];
  for (const segment of segments) {
    const match = BAND_SEGMENT_PATTERN.exec(segment);
    if (!match) {
      return {
        ok: false,
        error: `score_bands segment "${segment}" is malformed — expected "min-max:Label" with whole-number bounds, e.g. "0-39:Limited"`,
      };
    }
    const min = Number(match[1]);
    const max = Number(match[2]);
    const label = match[3];
    if (min > max) {
      return {
        ok: false,
        error: `score_bands segment "${segment}" has a min greater than its max`,
      };
    }
    bands.push({ min, max, label });
  }

  bands.sort((a, b) => a.min - b.min);
  return { ok: true, bands };
}

export function validateBandCoverage(bands: ScoreBand[], scoreMin: number, scoreMax: number): string[] {
  const errors: string[] = [];
  if (bands.length === 0) {
    return errors;
  }

  const sorted = [...bands].sort((a, b) => a.min - b.min);

  if (sorted[0].min !== scoreMin) {
    errors.push(`score_bands must start at score_min (${scoreMin}); starts at ${sorted[0].min}`);
  }
  const last = sorted[sorted.length - 1];
  if (last.max !== scoreMax) {
    errors.push(`score_bands must end at score_max (${scoreMax}); ends at ${last.max}`);
  }

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.min <= prev.max) {
      errors.push(
        `score_bands overlap between "${prev.label}" (up to ${prev.max}) and "${curr.label}" (from ${curr.min})`
      );
    } else if (curr.min !== prev.max + 1) {
      errors.push(
        `score_bands has a gap between "${prev.label}" (up to ${prev.max}) and "${curr.label}" (from ${curr.min})`
      );
    }
  }

  return errors;
}

export function bandFor(score: number, bands: ScoreBand[]): ScoreBand | undefined {
  return bands.find((band) => score >= band.min && score <= band.max);
}

// A single-hue, light-to-dark sequential ramp (never store hex in the
// spreadsheet — DATA_MODEL.md §4). Colour-blind safe and AA-checked for a
// #fcfcfb surface using the ordinal-ramp method: run
// `node scripts/validate_palette.js "<hex,...>" --mode light --ordinal`
// from the dataviz skill. This exact 5-step selection (every other step of
// the underlying 13-step ramp, i.e. index gaps of 2) is the one actually
// validated; pickBandColors() below generalises the same spacing rule to
// other band counts without re-running the validator for every case.
const SEQUENTIAL_RAMP = [
  "#cde2fb", "#b7d3f6", "#9ec5f4", "#86b6ef", "#6da7ec",
  "#5598e7", "#3987e5", "#2a78d6", "#256abf", "#1c5cab",
  "#184f95", "#104281", "#0d366b",
];
// Index of step 250 in SEQUENTIAL_RAMP — the lightest step that still
// clears 2:1 contrast against the #fcfcfb surface for an ordinal ramp.
const ORDINAL_SAFE_START = 3;

export function pickBandColors(count: number): string[] {
  const safeRange = SEQUENTIAL_RAMP.slice(ORDINAL_SAFE_START);
  if (count <= 0) return [];
  if (count === 1) return [safeRange[safeRange.length - 1]];

  const maxGap = Math.floor((safeRange.length - 1) / (count - 1));
  const gap = Math.max(2, maxGap); // a >=2-step gap is the validated-safe spacing
  return Array.from({ length: count }, (_, i) => safeRange[Math.min(i * gap, safeRange.length - 1)]);
}

export function colorForBand(band: ScoreBand, bands: ScoreBand[]): string {
  const sorted = [...bands].sort((a, b) => a.min - b.min);
  const colors = pickBandColors(sorted.length);
  const index = sorted.findIndex((b) => b.min === band.min && b.max === band.max);
  return colors[index] ?? colors[colors.length - 1];
}
