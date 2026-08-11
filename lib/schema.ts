import { z } from "zod";

// Raw row shapes, exactly as read from the workbook (see DATA_MODEL.md §1).
// Column presence for structural validation is derived from these shapes'
// keys, so a column here is a column the parser looks for by header name.

// parse-excel.ts renders a blank cell as "". Number("") is 0, not NaN, so
// z.coerce.number() alone would turn "no weight specified" into "weight of
// zero" — this preprocesses a blank string to undefined before coercion.
const optionalNumberFromCell = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
  z.coerce.number().optional()
);

export const RawMetaRowSchema = z.object({
  key: z.string().trim().min(1),
  value: z.string(),
});
export type RawMetaRow = z.infer<typeof RawMetaRowSchema>;

export const RawCountryRowSchema = z.object({
  country_id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  iso_code: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  display_order: z.coerce.number().int(),
  composite_score: optionalNumberFromCell,
  summary: z.string(),
});
export type RawCountryRow = z.infer<typeof RawCountryRowSchema>;

export const RawPillarRowSchema = z.object({
  pillar_id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  description: z.string(),
  display_order: z.coerce.number().int(),
  weight: optionalNumberFromCell,
});
export type RawPillarRow = z.infer<typeof RawPillarRowSchema>;

export const RawScoreRowSchema = z.object({
  country_id: z.string().trim().min(1),
  pillar_id: z.string().trim().min(1),
  score: z.coerce.number(),
  rationale: z.string(),
});
export type RawScoreRow = z.infer<typeof RawScoreRowSchema>;

export const RawReferenceRowSchema = z.object({
  country_id: z.string().trim().min(1),
  pillar_id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  publisher: z.string().trim().min(1),
  url: z.string().trim().min(1),
  published_date: z.string().trim().optional().nullable(),
});
export type RawReferenceRow = z.infer<typeof RawReferenceRowSchema>;

// Payload shapes — exactly what is stored in a snapshot's `payload` field and
// served to the client (see DATA_MODEL.md §4).

export const ScoreBandSchema = z.object({
  min: z.number(),
  max: z.number(),
  label: z.string().min(1),
});
export type ScoreBand = z.infer<typeof ScoreBandSchema>;

export const MetaSchema = z.object({
  index_name: z.string().min(1),
  as_of: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "must be YYYY-MM"),
  intro: z.string().min(1),
  score_min: z.number(),
  score_max: z.number(),
  score_bands: z.array(ScoreBandSchema).min(1),
  show_composite: z.boolean(),
  methodology: z.object({
    framework: z.string().min(1),
    scoring: z.string().min(1),
    sources: z.string().min(1),
    assumptions: z.string().min(1),
  }),
  disclaimer: z.string().min(1),
});
export type Meta = z.infer<typeof MetaSchema>;

export const CountrySchema = z.object({
  country_id: z.string().min(1),
  name: z.string().min(1),
  iso_code: z.string().min(1),
  slug: z.string().min(1),
  display_order: z.number().int(),
  composite_score: z.number().nullable(),
  summary: z.string().min(1),
});
export type Country = z.infer<typeof CountrySchema>;

export const PillarSchema = z.object({
  pillar_id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  display_order: z.number().int(),
  weight: z.number().nullable(),
});
export type Pillar = z.infer<typeof PillarSchema>;

export const ReferenceSchema = z.object({
  title: z.string().min(1),
  publisher: z.string().min(1),
  url: z.string().url(),
  published_date: z.string().nullable(),
});
export type Reference = z.infer<typeof ReferenceSchema>;

export const ScoreSchema = z.object({
  country_id: z.string().min(1),
  pillar_id: z.string().min(1),
  score: z.number(),
  rationale: z.string().min(1),
  references: z.array(ReferenceSchema),
});
export type Score = z.infer<typeof ScoreSchema>;

export const PayloadSchema = z.object({
  meta: MetaSchema,
  countries: z.array(CountrySchema),
  pillars: z.array(PillarSchema),
  scores: z.array(ScoreSchema),
});
export type Payload = z.infer<typeof PayloadSchema>;

// Diff report shape (see DATA_MODEL.md §2, "Diff report"). Fields identify
// records by display name, not id — this type exists to be read by a human
// on the upload screen, not joined against.
export const DiffSchema = z.object({
  scoresChanged: z.array(
    z.object({ country: z.string(), pillar: z.string(), from: z.number(), to: z.number() })
  ),
  rationalesEdited: z.array(z.object({ country: z.string(), pillar: z.string() })),
  referencesAdded: z.array(
    z.object({ country: z.string(), pillar: z.string(), title: z.string() })
  ),
  referencesRemoved: z.array(
    z.object({ country: z.string(), pillar: z.string(), title: z.string() })
  ),
  countriesAdded: z.array(z.string()),
  countriesRemoved: z.array(z.string()),
  metaChanged: z.array(z.string()),
});
export type Diff = z.infer<typeof DiffSchema>;

// DATA_MODEL.md types `diff_from_published` as `Diff | null`, but also says
// a first publish "returns the diff as 'first publish'" — those two
// statements collide, since `null` is also the natural value for "nothing
// changed". Representing first-publish as a distinct literal avoids that
// collision; see BUILD_PLAN.md's closing note on genuinely silent spots.
export type DiffResult = Diff | "first_publish";

export const REQUIRED_META_KEYS = [
  "index_name",
  "as_of",
  "intro",
  "score_min",
  "score_max",
  "score_bands",
  "show_composite",
  "methodology_framework",
  "methodology_scoring",
  "methodology_sources",
  "methodology_assumptions",
  "disclaimer",
] as const;

// DATA_MODEL.md requires a hidden `_template_version` cell but doesn't say
// where it lives. Storing it as an ordinary (hidden) row on the `meta` tab
// reuses the existing key/value parsing path instead of inventing a second
// mechanism for a single cell.
export const TEMPLATE_VERSION_KEY = "_template_version";

export const CURRENT_TEMPLATE_VERSION = "1";
