// Generates template/index-data-template.xlsx: the workbook handed to the
// client's team, filled with the CONTEXT.md §6 sample data so it doubles as
// the demo dataset. Run with `npm run generate-template`.
import path from "node:path";
import ExcelJS from "exceljs";
import {
  RawMetaRowSchema,
  RawCountryRowSchema,
  RawPillarRowSchema,
  RawScoreRowSchema,
  RawReferenceRowSchema,
  TEMPLATE_VERSION_KEY,
  CURRENT_TEMPLATE_VERSION,
} from "../lib/schema";

// process.cwd(), not __dirname: this runs as compiled output under
// .scripts-build/scripts/, but the script is always invoked via `npm run`
// from the repo root, so cwd is the reliable anchor for the real template/
// directory.
const OUTPUT_PATH = path.join(process.cwd(), "template", "index-data-template.xlsx");

// A generous buffer beyond the seeded rows so the client's team can add
// countries, pillars, scores, and references as new rows and immediately
// get the same dropdown validation and unlocked editing as the rest of the
// table, without re-applying protection settings by hand.
const ROW_BUFFER = 500;

// ---------------------------------------------------------------------------
// Sample data — see CONTEXT.md §6. Plausible in tone, deliberately generic,
// no fabricated statistics. Reference URLs point at real, stable, public
// sources so the dead-link checker has something genuine to work against.
// ---------------------------------------------------------------------------

const PILLARS = [
  {
    pillar_id: "infrastructure",
    name: "Infrastructure",
    description:
      "The availability and quality of digital and physical infrastructure, including connectivity, power, and data centres.",
    display_order: 1,
  },
  {
    pillar_id: "regulatory",
    name: "Regulatory environment",
    description:
      "The clarity, consistency, and enforcement of the regulatory and policy environment for digital markets.",
    display_order: 2,
  },
  {
    pillar_id: "skills",
    name: "Skills and talent",
    description:
      "The availability of a digitally skilled workforce and the strength of relevant education and training pipelines.",
    display_order: 3,
  },
  {
    pillar_id: "investment",
    name: "Investment and finance",
    description: "The volume and diversity of investment and financing available to support digital growth.",
    display_order: 4,
  },
  {
    pillar_id: "adoption",
    name: "Adoption and usage",
    description: "The extent to which businesses, government, and consumers actively use digital tools and services.",
    display_order: 5,
  },
] as const;

const COUNTRIES = [
  {
    country_id: "india",
    name: "India",
    iso_code: "IND",
    slug: "india",
    display_order: 1,
    summary:
      "This placeholder summary describes India as a large, fast-growing digital economy with strong momentum in mobile connectivity and digital payments, alongside continued work on infrastructure build-out and regulatory clarity. This text is generic sample content and does not reflect a completed assessment.",
    regulator: { publisher: "TRAI", title: "TRAI — Telecom Regulatory Authority of India", url: "https://www.trai.gov.in" },
    scores: { infrastructure: 68, regulatory: 61, skills: 74, investment: 59, adoption: 66 },
  },
  {
    country_id: "indonesia",
    name: "Indonesia",
    iso_code: "IDN",
    slug: "indonesia",
    display_order: 2,
    summary:
      "This placeholder summary describes Indonesia as an archipelagic market where connectivity infrastructure and digital adoption vary significantly by region, with ongoing investment in undersea cables and rural coverage. This text is generic sample content and does not reflect a completed assessment.",
    regulator: {
      publisher: "Kominfo",
      title: "Kominfo — Ministry of Communication and Informatics",
      url: "https://www.kominfo.go.id",
    },
    scores: { infrastructure: 57, regulatory: 54, skills: 62, investment: 51, adoption: 60 },
  },
  {
    country_id: "vietnam",
    name: "Vietnam",
    iso_code: "VNM",
    slug: "vietnam",
    display_order: 3,
    summary:
      "This placeholder summary describes Vietnam as a manufacturing-driven economy investing in digital infrastructure and skills development to support its growing technology sector. This text is generic sample content and does not reflect a completed assessment.",
    regulator: {
      publisher: "MIC",
      title: "MIC — Ministry of Information and Communications",
      url: "https://mic.gov.vn",
    },
    scores: { infrastructure: 63, regulatory: 58, skills: 69, investment: 55, adoption: 64 },
  },
] as const;

const REFERENCE_PAIRS: Record<string, { publisher: string; title: string; url: string }[]> = {
  infrastructure: [
    { publisher: "World Bank", title: "World Bank — Digital Development", url: "https://www.worldbank.org/en/topic/digitaldevelopment" },
    { publisher: "ITU", title: "ITU — ICT Statistics", url: "https://www.itu.int/en/ITU-D/Statistics/Pages/stat/default.aspx" },
  ],
  skills: [
    { publisher: "World Bank", title: "World Bank — Labor Markets", url: "https://www.worldbank.org/en/topic/labormarkets" },
    { publisher: "ITU", title: "ITU — Digital Inclusion", url: "https://www.itu.int/en/ITU-D/Digital-Inclusion/Pages/default.aspx" },
  ],
  investment: [
    { publisher: "OECD", title: "OECD — Investment", url: "https://www.oecd.org/investment/" },
    { publisher: "World Bank", title: "World Bank — Financial Sector", url: "https://www.worldbank.org/en/topic/financialsector" },
  ],
  adoption: [
    { publisher: "ITU", title: "ITU — ICT Statistics", url: "https://www.itu.int/en/ITU-D/Statistics/Pages/stat/default.aspx" },
    { publisher: "OECD", title: "OECD — Digital Economy Outlook", url: "https://www.oecd.org/digital/digital-economy-outlook/" },
  ],
  // "regulatory" is handled per-country below, pairing OECD with the
  // country's own regulator.
};

function rationaleFor(countryName: string, pillarDescription: string): string {
  return (
    `${countryName}'s score for this pillar reflects a placeholder assessment of ` +
    `${pillarDescription.charAt(0).toLowerCase()}${pillarDescription.slice(1)} It does not represent a ` +
    `factual analysis of ${countryName} and should not be interpreted as reflecting real-world conditions. ` +
    `This text exists to demonstrate how the dashboard renders rationale for a country-pillar pair.`
  );
}

const META_ENTRIES: [string, string][] = [
  [TEMPLATE_VERSION_KEY, CURRENT_TEMPLATE_VERSION],
  ["index_name", "Digital Infrastructure Readiness Index"],
  ["as_of", "2026-01"],
  [
    "intro",
    "The Digital Infrastructure Readiness Index compares digital infrastructure readiness across three countries using five pillars: infrastructure, regulatory environment, skills and talent, investment and finance, and adoption and usage. The data shown here is placeholder sample content.",
  ],
  ["score_min", "0"],
  ["score_max", "100"],
  ["score_bands", "0-39:Limited;40-59:Developing;60-74:Established;75-89:Advanced;90-100:Leading"],
  ["show_composite", "TRUE"],
  [
    "methodology_framework",
    "## Framework\n\nThe Digital Infrastructure Readiness Index is organised around five pillars: Infrastructure, Regulatory environment, Skills and talent, Investment and finance, and Adoption and usage. Each pillar is scored independently for every country, and an optional composite score summarises a country's overall position.\n\nThis is placeholder framework text pending the finalised methodology.",
  ],
  [
    "methodology_scoring",
    "## Scoring approach\n\nEach country-pillar pair receives a score between 0 and 100, grouped into five bands: Limited, Developing, Established, Advanced, and Leading. Scores in this sample dataset are illustrative and do not reflect a completed assessment.",
  ],
  [
    "methodology_sources",
    "## Data sources\n\nSample references in this dataset point to publicly available sources, including the World Bank, the International Telecommunication Union (ITU), the OECD, and national telecommunications regulators. Real source citations will replace these once the index is finalised.",
  ],
  [
    "methodology_assumptions",
    "## Assumptions and limitations\n\n- This is placeholder content for demonstration purposes only.\n- Scores, rationale, and composite values do not represent a completed Crisil assessment.\n- The scoring scale, bands, and pillar weights shown here are illustrative and subject to change.",
  ],
  [
    "disclaimer",
    "This index is illustrative sample content and does not constitute a credit rating, investment advice, or any assessment by Crisil or S&P Global. All scores, rationale, and references shown are placeholders pending the finalised index.",
  ],
];

// ---------------------------------------------------------------------------
// Workbook assembly
// ---------------------------------------------------------------------------

async function main() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Country Index Dashboard — generate-template.ts";
  workbook.created = new Date();

  buildMetaSheet(workbook);
  buildCountriesSheet(workbook);
  buildPillarsSheet(workbook);
  buildScoresSheet(workbook);
  buildReferencesSheet(workbook);

  for (const worksheet of workbook.worksheets) {
    await protect(worksheet);
  }

  await workbook.xlsx.writeFile(OUTPUT_PATH);
  console.log(`Wrote ${OUTPUT_PATH}`);
}

function protectDataEntrySheet(worksheet: ExcelJS.Worksheet, columnCount: number, dataRowCount: number): void {
  // Lock everything by default, then unlock the data-entry range (including
  // a buffer of blank rows below the seeded data) so the sheet's structure
  // is protected while the actual records stay freely editable.
  for (let col = 1; col <= columnCount; col++) {
    for (let row = 2; row <= dataRowCount + ROW_BUFFER; row++) {
      worksheet.getCell(row, col).protection = { locked: false };
    }
  }
}

async function protect(worksheet: ExcelJS.Worksheet): Promise<void> {
  await worksheet.protect("", {
    selectLockedCells: true,
    selectUnlockedCells: true,
    formatCells: false,
    formatColumns: false,
    formatRows: true,
    insertColumns: false,
    insertRows: true,
    insertHyperlinks: false,
    deleteColumns: false,
    deleteRows: false,
    sort: false,
    autoFilter: false,
    pivotTables: false,
  });
}

function buildMetaSheet(workbook: ExcelJS.Workbook): void {
  const worksheet = workbook.addWorksheet("meta");
  const columns = Object.keys(RawMetaRowSchema.shape);

  worksheet.addTable({
    name: "tbl_meta",
    ref: "A1",
    headerRow: true,
    totalsRow: false,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: columns.map((name) => ({ name })),
    rows: META_ENTRIES,
  });

  worksheet.columns = [{ width: 24 }, { width: 100 }];
  // The _template_version row is the first data row (row 2) — hidden so the
  // client's team doesn't need to think about it, per DATA_MODEL.md §1.
  worksheet.getRow(2).hidden = true;

  protectDataEntrySheet(worksheet, columns.length, META_ENTRIES.length);
}

function buildCountriesSheet(workbook: ExcelJS.Workbook): void {
  const worksheet = workbook.addWorksheet("countries");
  const columns = Object.keys(RawCountryRowSchema.shape);

  const rows = COUNTRIES.map((c) => {
    const compositeScore =
      (c.scores.infrastructure + c.scores.regulatory + c.scores.skills + c.scores.investment + c.scores.adoption) / 5;
    return [c.country_id, c.name, c.iso_code, c.slug, c.display_order, compositeScore, c.summary];
  });

  worksheet.addTable({
    name: "tbl_countries",
    ref: "A1",
    headerRow: true,
    totalsRow: false,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: columns.map((name) => ({ name })),
    rows,
  });

  worksheet.columns = [
    { width: 14 }, { width: 16 }, { width: 10 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 80 },
  ];

  protectDataEntrySheet(worksheet, columns.length, rows.length);
}

function buildPillarsSheet(workbook: ExcelJS.Workbook): void {
  const worksheet = workbook.addWorksheet("pillars");
  const columns = Object.keys(RawPillarRowSchema.shape);

  const rows = PILLARS.map((p) => [p.pillar_id, p.name, p.description, p.display_order, ""]);

  worksheet.addTable({
    name: "tbl_pillars",
    ref: "A1",
    headerRow: true,
    totalsRow: false,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: columns.map((name) => ({ name })),
    rows,
  });

  worksheet.columns = [{ width: 18 }, { width: 24 }, { width: 90 }, { width: 14 }, { width: 10 }];

  protectDataEntrySheet(worksheet, columns.length, rows.length);
}

function buildScoresSheet(workbook: ExcelJS.Workbook): void {
  const worksheet = workbook.addWorksheet("scores");
  const columns = Object.keys(RawScoreRowSchema.shape);

  const rows: (string | number)[][] = [];
  for (const country of COUNTRIES) {
    for (const pillar of PILLARS) {
      const score = country.scores[pillar.pillar_id as keyof typeof country.scores];
      rows.push([country.country_id, pillar.pillar_id, score, rationaleFor(country.name, pillar.description)]);
    }
  }

  worksheet.addTable({
    name: "tbl_scores",
    ref: "A1",
    headerRow: true,
    totalsRow: false,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: columns.map((name) => ({ name })),
    rows,
  });

  worksheet.columns = [{ width: 14 }, { width: 16 }, { width: 10 }, { width: 100 }];

  applyIdDropdown(worksheet, columnIndexOf(columns, "country_id"), "countries", "A");
  applyIdDropdown(worksheet, columnIndexOf(columns, "pillar_id"), "pillars", "A");
  applyScoreValidation(worksheet, columnIndexOf(columns, "score"));

  protectDataEntrySheet(worksheet, columns.length, rows.length);
}

function buildReferencesSheet(workbook: ExcelJS.Workbook): void {
  const worksheet = workbook.addWorksheet("references");
  const columns = Object.keys(RawReferenceRowSchema.shape);

  const rows: (string | number)[][] = [];
  for (const country of COUNTRIES) {
    for (const pillar of PILLARS) {
      const refs =
        pillar.pillar_id === "regulatory"
          ? [{ publisher: "OECD", title: "OECD — Digital Economy Policy", url: "https://www.oecd.org/digital/" }, country.regulator]
          : REFERENCE_PAIRS[pillar.pillar_id];
      for (const ref of refs) {
        rows.push([country.country_id, pillar.pillar_id, ref.title, ref.publisher, ref.url, "2025-06-01"]);
      }
    }
  }

  worksheet.addTable({
    name: "tbl_references",
    ref: "A1",
    headerRow: true,
    totalsRow: false,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: columns.map((name) => ({ name })),
    rows,
  });

  worksheet.columns = [
    { width: 14 }, { width: 16 }, { width: 45 }, { width: 16 }, { width: 55 }, { width: 16 },
  ];

  applyIdDropdown(worksheet, columnIndexOf(columns, "country_id"), "countries", "A");
  applyIdDropdown(worksheet, columnIndexOf(columns, "pillar_id"), "pillars", "A");

  protectDataEntrySheet(worksheet, columns.length, rows.length);
}

function columnIndexOf(columns: string[], name: string): number {
  const index = columns.indexOf(name);
  if (index === -1) throw new Error(`column "${name}" not found`);
  return index + 1; // 1-based for exceljs cell addressing
}

// Sources a dropdown from a generous fixed range on the referenced sheet
// (e.g. countries!$A$2:$A$1000), rather than a structured table reference,
// so it works reliably regardless of Excel version. The range covers the
// same row buffer as the unlocked editing area, so newly added countries or
// pillars are already valid dropdown sources.
function applyIdDropdown(
  worksheet: ExcelJS.Worksheet,
  columnIndex: number,
  sourceSheet: "countries" | "pillars",
  sourceColumnLetter: string
): void {
  const formula = `${sourceSheet}!$${sourceColumnLetter}$2:$${sourceColumnLetter}$${1 + ROW_BUFFER}`;
  // One shared object reference, not a fresh literal per cell — exceljs
  // writes one merged sqref range per distinct validation object. Distinct
  // (if structurally identical) objects were written as separate,
  // overlapping <dataValidation> ranges.
  const validation: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: false,
    showErrorMessage: true,
    errorTitle: "Unknown id",
    error: `Value must match an id from the ${sourceSheet} tab.`,
    formulae: [formula],
  };
  for (let row = 2; row <= 1 + ROW_BUFFER; row++) {
    worksheet.getCell(row, columnIndex).dataValidation = validation;
  }
}

function applyScoreValidation(worksheet: ExcelJS.Worksheet, columnIndex: number): void {
  const scoreMinRow = META_ENTRIES.findIndex(([key]) => key === "score_min") + 2;
  const scoreMaxRow = META_ENTRIES.findIndex(([key]) => key === "score_max") + 2;
  const validation: ExcelJS.DataValidation = {
    type: "decimal",
    operator: "between",
    allowBlank: false,
    showErrorMessage: true,
    errorTitle: "Score out of range",
    error: "Score must be a number within the range set by meta.score_min and meta.score_max.",
    formulae: [`meta!$B$${scoreMinRow}`, `meta!$B$${scoreMaxRow}`],
  };
  for (let row = 2; row <= 1 + ROW_BUFFER; row++) {
    worksheet.getCell(row, columnIndex).dataValidation = validation;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
