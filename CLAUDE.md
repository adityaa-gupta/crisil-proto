# CLAUDE.md

Working rules for this repo. These survive across sessions — read before writing
code. Full spec lives in `CONTEXT.md`, `FLOW.md`, `DATA_MODEL.md`,
`TECH_SPEC.md`, `BUILD_PLAN.md`. This file is the condensed, load-bearing subset
that must never be silently violated.

## Non-negotiables (CONTEXT.md §7)

- **Sanitise all text before storage, not just before render.** Rationale,
  summary, and every other workbook-sourced text field gets HTML stripped on
  ingest. Never `dangerouslySetInnerHTML` on anything that originated from the
  workbook. One missed call site and the site is defaceable.
- **Sample-data banner while data is placeholder.** Site-wide, persistent:
  "Sample data — not a Crisil assessment". Pair with `robots: noindex, nofollow`
  until real data lands. Controlled by `SHOW_SAMPLE_DATA_BANNER`.
- **No Crisil branding yet.** No logo, no brand colours, no company name in UI
  chrome until the brand kit arrives. Neutral styling only.
- **Disclaimer slot, always present.** Footer block populated from
  `meta.disclaimer`. Reserve the layout space now even with placeholder text.
- **Every published snapshot names who published it and when.** `published_by`
  / `published_at` (and `created_by` / `created_at`) are not optional fields.
- **Accessibility floor on every public page.** Semantic HTML, visible keyboard
  focus, WCAG 2.1 AA contrast, respects reduced motion, usable at 320px. Score
  is never colour-alone — always numeral + band colour + text label together.

## Working notes (BUILD_PLAN.md, end)

- **Data layer before UI.** `DATA_MODEL.md` shapes are the contract. Get
  `schema.ts`, `parse-excel.ts`, `validate.ts`, `bands.ts`, `snapshots.ts` right
  first — the UI phases are assembly, not redesign, if this is solid.
- **The validation layer is the product.** The dashboard itself is
  straightforward; what actually protects the client is the code that stops a
  bad number reaching a public page carrying their name. Spend the care there,
  not on UI polish.
- **Don't optimise prematurely.** Fifteen records today, growing slowly. No
  pagination, no virtualised lists, no query tuning. Clarity over cleverness
  everywhere in this codebase.
- **Sample data must look like sample data.** Plausible in tone, obviously not
  a real finding, always behind the banner. Fictional scores attached to real
  country names, on a page that could be mistaken for actual Crisil work, is a
  reputational problem — not a cosmetic one.
- **When a doc requirement conflicts with normal practice, the doc wins.**
  Where the docs are genuinely silent, take the simpler option and leave a
  comment saying that's what happened and why.

## Standing architectural constraints (do not re-litigate)

- Editing is decoupled from publishing — no code path lets an upload reach the
  public site without an explicit human Publish confirmation.
- MongoDB is the system of record. Every publish is a complete, immutable
  snapshot with a monotonic `version`. Nothing is ever deleted; superseded
  snapshots become `archived`.
- Every uploaded workbook (accepted and rejected) is retained in Azure Blob
  Storage. Write the blob before creating any Mongo document referencing it.
- Public pages are static + cached; Mongo is never in the public request path.
  Publishing triggers `revalidateTag('index-data')` — that is the entire
  "go live" mechanism.
- Single Next.js app (App Router) — public, admin, and API routes in one repo,
  one deployment. No separate backend service, no ORM.
- The frontend is fully data-driven. No country name, pillar name, count, or
  score band threshold is ever hardcoded in a component. Adding a country is a
  spreadsheet row, never a code change — this is the constraint the whole
  project exists to protect.

## Out of scope for v1 (do not build)

Month-on-month trend charts, country comparison / side-by-side view, PDF/CSV
export, multi-language support, a public API, automated file-watching
(SharePoint/Drive), email/Teams approval workflow. Note these in the README as
future work if touched.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
