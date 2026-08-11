import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { parseWorkbook } from "./parse-excel";

async function buildWorkbookBuffer(options?: {
  omitSheet?: string;
  omitColumn?: { sheet: string; column: string };
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();

  const meta = workbook.addWorksheet("meta");
  meta.addRow(["Key", "Value"]); // deliberately mixed-case header to test case-insensitive matching
  meta.addRow(["index_name", "Test Index"]);
  meta.addRow(["_template_version", "1"]);

  const countries = workbook.addWorksheet("countries");
  const countryColumns = ["country_id", "name", "iso_code", "slug", "display_order", "composite_score", "summary"];
  const countryHeader = options?.omitColumn?.sheet === "countries"
    ? countryColumns.filter((c) => c !== options.omitColumn!.column)
    : countryColumns;
  countries.addRow(countryHeader.map((c) => `  ${c.toUpperCase()}  `)); // whitespace + case noise
  countries.addRow(["india", "India", "IND", "india", 1, 70, "India summary."]);

  const pillars = workbook.addWorksheet("pillars");
  pillars.addRow(["pillar_id", "name", "description", "display_order", "weight"]);
  pillars.addRow(["infrastructure", "Infrastructure", "Infra description.", 1, ""]);

  const scores = workbook.addWorksheet("scores");
  scores.addRow(["country_id", "pillar_id", "score", "rationale"]);
  scores.addRow(["india", "infrastructure", 72, "A rationale."]);

  if (options?.omitSheet !== "references") {
    const references = workbook.addWorksheet("references");
    references.addRow(["country_id", "pillar_id", "title", "publisher", "url", "published_date"]);
    references.addRow([
      "india",
      "infrastructure",
      "World Bank Report",
      "World Bank",
      "https://worldbank.org/report",
      "",
    ]);
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

test("parseWorkbook matches columns by header name, case-insensitively and trimmed", async () => {
  const buffer = await buildWorkbookBuffer();
  const result = await parseWorkbook(buffer);
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.workbook.countries.found, true);
  assert.deepEqual(result.workbook.countries.missingColumns, []);
  assert.equal(result.workbook.countries.rows.length, 1);
  assert.equal(result.workbook.countries.rows[0].country_id, "india");
  assert.equal(result.workbook.countries.rows[0].name, "India");
});

test("parseWorkbook reports a tab as not found when it is absent", async () => {
  const buffer = await buildWorkbookBuffer({ omitSheet: "references" });
  const result = await parseWorkbook(buffer);
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.workbook.references.found, false);
  assert.equal(result.workbook.references.rows.length, 0);
});

test("parseWorkbook reports a missing column by header name", async () => {
  const buffer = await buildWorkbookBuffer({ omitColumn: { sheet: "countries", column: "summary" } });
  const result = await parseWorkbook(buffer);
  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.workbook.countries.found, true);
  assert.deepEqual(result.workbook.countries.missingColumns, ["summary"]);
});

test("parseWorkbook skips fully blank trailing rows", async () => {
  const workbook = new ExcelJS.Workbook();
  const pillars = workbook.addWorksheet("pillars");
  pillars.addRow(["pillar_id", "name", "description", "display_order", "weight"]);
  pillars.addRow(["infrastructure", "Infrastructure", "Infra description.", 1, ""]);
  pillars.addRow([]); // blank trailing row, as Excel often leaves behind
  const arrayBuffer = await workbook.xlsx.writeBuffer();

  const result = await parseWorkbook(Buffer.from(arrayBuffer));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.workbook.pillars.rows.length, 1);
});

test("parseWorkbook rejects a buffer that isn't a valid workbook", async () => {
  const result = await parseWorkbook(Buffer.from("not an excel file"));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /could not be read/);
});
