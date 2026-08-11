import test from "node:test";
import assert from "node:assert/strict";
import { parseScoreBands, validateBandCoverage, bandFor } from "./bands";

const SAMPLE_BANDS_RAW = "0-39:Limited;40-59:Developing;60-74:Established;75-89:Advanced;90-100:Leading";

test("parseScoreBands parses a well-formed band string in order", () => {
  const result = parseScoreBands(SAMPLE_BANDS_RAW);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.bands, [
    { min: 0, max: 39, label: "Limited" },
    { min: 40, max: 59, label: "Developing" },
    { min: 60, max: 74, label: "Established" },
    { min: 75, max: 89, label: "Advanced" },
    { min: 90, max: 100, label: "Leading" },
  ]);
});

test("parseScoreBands sorts out-of-order segments by min", () => {
  const result = parseScoreBands("40-59:Developing;0-39:Limited");
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.bands[0].label, "Limited");
  assert.equal(result.bands[1].label, "Developing");
});

test("parseScoreBands rejects an empty string", () => {
  const result = parseScoreBands("");
  assert.equal(result.ok, false);
});

test("parseScoreBands rejects a malformed segment", () => {
  const result = parseScoreBands("0-39 Limited;40-59:Developing");
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /malformed/);
});

test("parseScoreBands rejects a segment with non-integer bounds", () => {
  const result = parseScoreBands("0-39.5:Limited;40-100:Rest");
  assert.equal(result.ok, false);
});

test("parseScoreBands rejects a segment where min > max", () => {
  const result = parseScoreBands("50-10:Backwards");
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /min greater than/);
});

test("validateBandCoverage accepts the sample bands for a 0-100 scale", () => {
  const parsed = parseScoreBands(SAMPLE_BANDS_RAW);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const errors = validateBandCoverage(parsed.bands, 0, 100);
  assert.deepEqual(errors, []);
});

test("validateBandCoverage reports a gap between bands", () => {
  const parsed = parseScoreBands("0-39:Limited;41-100:Rest");
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const errors = validateBandCoverage(parsed.bands, 0, 100);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /gap/);
});

test("validateBandCoverage reports an overlap between bands", () => {
  const parsed = parseScoreBands("0-40:Limited;39-100:Rest");
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const errors = validateBandCoverage(parsed.bands, 0, 100);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /overlap/);
});

test("validateBandCoverage reports bands not starting at score_min", () => {
  const parsed = parseScoreBands("1-100:Everything");
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const errors = validateBandCoverage(parsed.bands, 0, 100);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /must start at score_min/);
});

test("validateBandCoverage reports bands not ending at score_max", () => {
  const parsed = parseScoreBands("0-99:Almost");
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const errors = validateBandCoverage(parsed.bands, 0, 100);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /must end at score_max/);
});

test("bandFor finds the band containing a mid-range score", () => {
  const parsed = parseScoreBands(SAMPLE_BANDS_RAW);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(bandFor(72, parsed.bands)?.label, "Established");
});

test("bandFor matches the lower boundary of a band (inclusive)", () => {
  const parsed = parseScoreBands(SAMPLE_BANDS_RAW);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(bandFor(40, parsed.bands)?.label, "Developing");
});

test("bandFor matches the upper boundary of a band (inclusive)", () => {
  const parsed = parseScoreBands(SAMPLE_BANDS_RAW);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(bandFor(39, parsed.bands)?.label, "Limited");
});

test("bandFor matches the absolute lowest and highest scores", () => {
  const parsed = parseScoreBands(SAMPLE_BANDS_RAW);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(bandFor(0, parsed.bands)?.label, "Limited");
  assert.equal(bandFor(100, parsed.bands)?.label, "Leading");
});

test("bandFor returns undefined for a score outside every band", () => {
  const parsed = parseScoreBands("0-39:Limited;41-100:Rest"); // deliberate gap at 40
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(bandFor(40, parsed.bands), undefined);
  assert.equal(bandFor(-1, parsed.bands), undefined);
  assert.equal(bandFor(101, parsed.bands), undefined);
});
