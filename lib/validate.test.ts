import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitiseText,
  validateWorkbook,
  computeDiff,
  checkReferenceLinks,
  sha256,
} from "./validate";
import type { ParsedWorkbook } from "./parse-excel";
import type { Payload } from "./schema";
import { buildValidWorkbook, clone, LONG_RATIONALE } from "./__fixtures__/valid-workbook";

function errorCodes(result: { errors: { code: string }[] }): string[] {
  return result.errors.map((e) => e.code);
}

// --- sanitisation -----------------------------------------------------------

test("sanitiseText strips HTML tags but keeps their inner text", () => {
  const result = sanitiseText("<script>alert(1)</script> hello");
  assert.equal(result.includes("<script"), false);
  assert.equal(result.includes("</script>"), false);
  assert.match(result, /alert\(1\)/);
  assert.match(result, /hello/);
});

test("sanitiseText normalises smart quotes, dashes, ellipses and nbsp", () => {
  const result = sanitiseText("“Hello” — it’s a test… ok");
  assert.equal(result, `"Hello" - it's a test... ok`);
});

test("sanitiseText trims and collapses internal whitespace runs", () => {
  const result = sanitiseText("   too    much   space   ");
  assert.equal(result, "too much space");
});

// --- happy path --------------------------------------------------------------

test("validateWorkbook accepts a well-formed workbook with no errors or warnings", () => {
  const result = validateWorkbook(buildValidWorkbook());
  assert.equal(result.passed, true);
  if (!result.passed) return;
  assert.deepEqual(result.warnings, []);
  assert.equal(result.payload.scores.length, 4);
  assert.equal(result.payload.countries.length, 2);
});

// --- structural: missing tab / missing column --------------------------------

test("validateWorkbook stops with a structural error when a tab is missing", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.references = { found: false, missingColumns: [], rows: [] };
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.deepEqual(errorCodes(result), ["missing_tab"]);
  assert.equal(result.errors[0].tab, "references");
});

test("validateWorkbook stops with a structural error when a required column is missing", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.countries.missingColumns = ["summary"];
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].code, "missing_column");
  assert.equal(result.errors[0].tab, "countries");
  assert.equal(result.errors[0].column, "summary");
});

// --- structural: duplicate ids, foreign keys, pair counts --------------------

test("validateWorkbook reports a duplicate country_id as a structural error", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.countries.rows[1].country_id = "india"; // now duplicates row 2
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.some((e) => e.code === "duplicate_value" && e.column === "country_id"), true);
});

test("validateWorkbook reports an unknown country_id referenced from scores", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows[0].country_id = "atlantis";
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.some((e) => e.code === "unknown_country_id"), true);
});

test("validateWorkbook reports a duplicate country-pillar pair in scores", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows.push({
    __row: 6,
    country_id: "india",
    pillar_id: "infrastructure",
    score: 80,
    rationale: LONG_RATIONALE,
  });
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].code, "duplicate_score_pair");
  assert.match(result.errors[0].message, /India \/ Infrastructure/);
});

test("validateWorkbook reports a missing country-pillar pair in scores", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows = workbook.scores.rows.filter(
    (r) => !(r.country_id === "vietnam" && r.pillar_id === "regulatory")
  );
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors[0].code, "missing_score_pair");
  assert.match(result.errors[0].message, /Vietnam \/ Regulatory environment/);
});

// --- content: script tag sanitisation is applied before validation ----------

test("validateWorkbook sanitises a <script> tag out of a rationale and still publishes it", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows[0].rationale = `<script>alert(1)</script> ${LONG_RATIONALE}`;
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, true);
  if (!result.passed) return;
  const score = result.payload.scores.find((s) => s.country_id === "india" && s.pillar_id === "infrastructure");
  assert.ok(score);
  assert.equal(score!.rationale.includes("<script"), false);
  assert.equal(score!.rationale.includes("</script>"), false);
});

// --- content: score range and band membership --------------------------------

test("validateWorkbook rejects a score outside score_min/score_max", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows[0].score = 150;
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.some((e) => e.code === "score_out_of_range"), true);
});

test("validateWorkbook accepts scores exactly on a band boundary", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows[0].score = 39; // top of "Limited"
  workbook.scores.rows[1].score = 40; // bottom of "Developing"
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, true);
});

test("validateWorkbook rejects a decimal score landing between two integer-bounded bands", () => {
  // Coverage is whole and gapless (0-39, 40-59, ...), so this isn't a
  // score_bands_coverage error — it's a single score, 39.5, that doesn't
  // land in either neighbouring band. See the comment in bands.ts.
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows[0].score = 39.5;
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.some((e) => e.code === "score_no_band"), true);
});

// --- content: slug uniqueness is a content error, not structural ------------

test("validateWorkbook reports a duplicate slug as a content error without stopping earlier", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.countries.rows[1].slug = "india"; // duplicates row 1's slug, different country_id
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.some((e) => e.code === "duplicate_value" && e.column === "slug"), true);
});

// --- content: meta rules ------------------------------------------------------

test("validateWorkbook rejects an as_of date in the future", () => {
  const workbook = clone(buildValidWorkbook());
  const metaRow = workbook.meta.rows.find((r) => r.key === "as_of")!;
  metaRow.value = "2099-01";
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.some((e) => e.code === "future_as_of"), true);
});

// --- content: reference URL must be well-formed https ------------------------

test("validateWorkbook rejects a non-https reference URL", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.references.rows[0].url = "http://insecure.example.com";
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, false);
  if (result.passed) return;
  assert.equal(result.errors.some((e) => e.code === "invalid_url"), true);
});

// --- warnings ------------------------------------------------------------------

test("validateWorkbook warns on a short rationale but still passes", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.scores.rows[0].rationale = "Too short.";
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, true);
  if (!result.passed) return;
  assert.equal(result.warnings.some((w) => w.code === "short_rationale"), true);
});

test("validateWorkbook warns when a score has no references", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.references.rows = workbook.references.rows.filter(
    (r) => !(r.country_id === "india" && r.pillar_id === "infrastructure")
  );
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, true);
  if (!result.passed) return;
  assert.equal(result.warnings.some((w) => w.code === "no_references"), true);
});

test("validateWorkbook warns when composite_score doesn't match its pillar scores", () => {
  const workbook = clone(buildValidWorkbook());
  workbook.countries.rows[0].composite_score = 10; // actual pillar average is 70
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, true);
  if (!result.passed) return;
  assert.equal(result.warnings.some((w) => w.code === "composite_mismatch"), true);
});

// --- diff ------------------------------------------------------------------

function payloadFrom(workbook: ParsedWorkbook): Payload {
  const result = validateWorkbook(workbook);
  assert.equal(result.passed, true);
  if (!result.passed) throw new Error("fixture must be valid");
  return result.payload;
}

test("computeDiff returns 'first_publish' when there is no published snapshot", () => {
  const payload = payloadFrom(buildValidWorkbook());
  assert.equal(computeDiff(payload, null), "first_publish");
});

test("computeDiff detects changed scores, edited rationale, and reference changes", () => {
  const published = payloadFrom(buildValidWorkbook());
  const incomingWorkbook = clone(buildValidWorkbook());
  incomingWorkbook.scores.rows[0].score = 80; // was 72
  incomingWorkbook.scores.rows[0].rationale = `${LONG_RATIONALE} Updated.`;
  incomingWorkbook.references.rows[0].url = "https://worldbank.org/report-v2"; // replaces old url
  const incoming = payloadFrom(incomingWorkbook);

  const diff = computeDiff(incoming, published);
  assert.notEqual(diff, "first_publish");
  if (diff === "first_publish") return;

  assert.deepEqual(diff.scoresChanged, [{ country: "India", pillar: "Infrastructure", from: 72, to: 80 }]);
  assert.deepEqual(diff.rationalesEdited, [{ country: "India", pillar: "Infrastructure" }]);
  assert.deepEqual(diff.referencesAdded, [
    { country: "India", pillar: "Infrastructure", title: "World Bank Report" },
  ]);
  assert.deepEqual(diff.referencesRemoved, [
    { country: "India", pillar: "Infrastructure", title: "World Bank Report" },
  ]);
});

test("computeDiff detects added and removed countries and changed meta keys", () => {
  const published = payloadFrom(buildValidWorkbook());
  const incomingWorkbook = clone(buildValidWorkbook());
  incomingWorkbook.countries.rows = incomingWorkbook.countries.rows.filter((r) => r.country_id !== "vietnam");
  incomingWorkbook.countries.rows.push({
    __row: 10,
    country_id: "indonesia",
    name: "Indonesia",
    iso_code: "IDN",
    slug: "indonesia",
    display_order: 3,
    composite_score: 66,
    summary: "Indonesia summary text.",
  });
  incomingWorkbook.scores.rows = incomingWorkbook.scores.rows.filter((r) => r.country_id !== "vietnam");
  incomingWorkbook.scores.rows.push(
    { __row: 10, country_id: "indonesia", pillar_id: "infrastructure", score: 66, rationale: LONG_RATIONALE },
    { __row: 11, country_id: "indonesia", pillar_id: "regulatory", score: 66, rationale: LONG_RATIONALE }
  );
  incomingWorkbook.references.rows = incomingWorkbook.references.rows.filter((r) => r.country_id !== "vietnam");
  const metaRow = incomingWorkbook.meta.rows.find((r) => r.key === "intro")!;
  metaRow.value = "A different intro sentence.";

  const incoming = payloadFrom(incomingWorkbook);
  const diff = computeDiff(incoming, published);
  assert.notEqual(diff, "first_publish");
  if (diff === "first_publish") return;

  assert.deepEqual(diff.countriesAdded, ["Indonesia"]);
  assert.deepEqual(diff.countriesRemoved, ["Vietnam"]);
  assert.ok(diff.metaChanged.includes("intro"));
});

// --- reference link checking (network mocked) --------------------------------

test("checkReferenceLinks marks a 200 response as ok and a 404 as not ok", async () => {
  const fetchImpl = (async (url: string) => {
    return { ok: url.endsWith("/good") } as Response;
  }) as typeof fetch;

  const results = await checkReferenceLinks(["https://example.com/good", "https://example.com/bad"], {
    fetchImpl,
  });
  assert.equal(results.get("https://example.com/good"), true);
  assert.equal(results.get("https://example.com/bad"), false);
});

test("checkReferenceLinks treats a thrown/aborted request as a warning outcome, not a crash", async () => {
  const fetchImpl = (async () => {
    throw new Error("timeout");
  }) as typeof fetch;

  const results = await checkReferenceLinks(["https://example.com/slow"], { fetchImpl });
  assert.equal(results.get("https://example.com/slow"), false);
});

test("checkReferenceLinks only checks each unique URL once", async () => {
  let calls = 0;
  const fetchImpl = (async () => {
    calls++;
    return { ok: true } as Response;
  }) as typeof fetch;

  await checkReferenceLinks(["https://example.com/a", "https://example.com/a"], { fetchImpl });
  assert.equal(calls, 1);
});

// --- checksum ------------------------------------------------------------------

test("sha256 is deterministic and prefixed", () => {
  const digest = sha256(Buffer.from("hello"));
  assert.match(digest, /^sha256:[0-9a-f]{64}$/);
  assert.equal(digest, sha256(Buffer.from("hello")));
});
