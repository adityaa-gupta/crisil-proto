import type { ParsedWorkbook } from "../parse-excel";

export const LONG_RATIONALE =
  "This rationale explains the reasoning behind the assigned score in enough detail to exceed one hundred characters, satisfying the warning threshold for testing purposes.";

export const SCORE_BANDS_RAW = "0-39:Limited;40-59:Developing;60-74:Established;75-89:Advanced;90-100:Leading";

// A minimal, valid two-country/two-pillar workbook used as a shared starting
// point across test files — mutate a clone() of it per test rather than
// building bespoke fixtures for every scenario.
export function buildValidWorkbook(): ParsedWorkbook {
  const metaEntries: [string, string][] = [
    ["_template_version", "1"],
    ["index_name", "Digital Infrastructure Readiness Index"],
    ["as_of", "2026-01"],
    ["intro", "A short intro sentence about the index."],
    ["score_min", "0"],
    ["score_max", "100"],
    ["score_bands", SCORE_BANDS_RAW],
    ["show_composite", "TRUE"],
    ["methodology_framework", "Framework description."],
    ["methodology_scoring", "Scoring description."],
    ["methodology_sources", "Sources description."],
    ["methodology_assumptions", "Assumptions description."],
    ["disclaimer", "This index is not a credit rating."],
  ];

  return {
    meta: {
      found: true,
      missingColumns: [],
      rows: metaEntries.map(([key, value], i) => ({ __row: i + 2, key, value })),
    },
    countries: {
      found: true,
      missingColumns: [],
      rows: [
        {
          __row: 2,
          country_id: "india",
          name: "India",
          iso_code: "IND",
          slug: "india",
          display_order: 1,
          composite_score: 70,
          summary: "India summary text.",
        },
        {
          __row: 3,
          country_id: "vietnam",
          name: "Vietnam",
          iso_code: "VNM",
          slug: "vietnam",
          display_order: 2,
          composite_score: 65,
          summary: "Vietnam summary text.",
        },
      ],
    },
    pillars: {
      found: true,
      missingColumns: [],
      rows: [
        {
          __row: 2,
          pillar_id: "infrastructure",
          name: "Infrastructure",
          description: "Infra description.",
          display_order: 1,
          weight: "",
        },
        {
          __row: 3,
          pillar_id: "regulatory",
          name: "Regulatory environment",
          description: "Reg description.",
          display_order: 2,
          weight: "",
        },
      ],
    },
    scores: {
      found: true,
      missingColumns: [],
      rows: [
        { __row: 2, country_id: "india", pillar_id: "infrastructure", score: 72, rationale: LONG_RATIONALE },
        { __row: 3, country_id: "india", pillar_id: "regulatory", score: 68, rationale: LONG_RATIONALE },
        { __row: 4, country_id: "vietnam", pillar_id: "infrastructure", score: 61, rationale: LONG_RATIONALE },
        { __row: 5, country_id: "vietnam", pillar_id: "regulatory", score: 69, rationale: LONG_RATIONALE },
      ],
    },
    references: {
      found: true,
      missingColumns: [],
      rows: [
        {
          __row: 2,
          country_id: "india",
          pillar_id: "infrastructure",
          title: "World Bank Report",
          publisher: "World Bank",
          url: "https://worldbank.org/report",
          published_date: "2025-01-01",
        },
        {
          __row: 3,
          country_id: "india",
          pillar_id: "regulatory",
          title: "ITU Report",
          publisher: "ITU",
          url: "https://itu.int/report",
          published_date: "",
        },
        {
          __row: 4,
          country_id: "vietnam",
          pillar_id: "infrastructure",
          title: "OECD Report",
          publisher: "OECD",
          url: "https://oecd.org/report",
          published_date: "",
        },
        {
          __row: 5,
          country_id: "vietnam",
          pillar_id: "regulatory",
          title: "ITU Vietnam Report",
          publisher: "ITU",
          url: "https://itu.int/vietnam",
          published_date: "",
        },
      ],
    },
  };
}

export function clone(workbook: ParsedWorkbook): ParsedWorkbook {
  return structuredClone(workbook);
}
