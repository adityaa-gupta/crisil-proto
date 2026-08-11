# Updating the index — instructions for the client's team

This file is `index-data-template.xlsx`. It's the only thing you need to
edit to update what the public dashboard shows. There's no code involved —
fill in the spreadsheet, upload it, and the site updates.

## Before you start

**Everything in this workbook becomes public.** Every cell you fill in —
including anything in a column you don't think is shown, like `publisher` or
`published_date` — ends up on the live site once someone publishes it. Never
put internal notes, draft commentary, or anything not meant for the public
in this file. If you need to leave a note for a colleague, do it outside the
workbook.

## The five tabs

| Tab | What it holds |
|---|---|
| `meta` | Index name, intro text, the scoring scale, and the methodology page content |
| `countries` | One row per country: name, summary, composite score |
| `pillars` | One row per pillar: name, description, optional weight |
| `scores` | One row per country-pillar pair: the score and its rationale |
| `references` | The source links backing up each score — as many as you need |

## Rules that keep the upload working

- **Don't insert, delete, or rename columns.** The sheet is locked to stop
  this by accident. If a column is genuinely wrong, ask for a new template
  rather than editing the structure — the upload matches columns by their
  header name exactly.
- **Add a new record by adding a row.** Adding a fourth country, a sixth
  pillar, or a second reference for a score is always just a new row at the
  bottom of the relevant tab. The dropdowns and validation already extend
  hundreds of rows below the current data, so a new row picks them up
  automatically.
- **`country_id` and `pillar_id` must match exactly.** Use the dropdown in
  the `scores` and `references` tabs rather than typing these by hand — it
  only offers ids that actually exist in the `countries` and `pillars` tabs.
- **Scores must be a number within the scale set in `meta`.** Typing
  something outside `score_min`–`score_max` (or non-numeric) will be
  rejected when you try to enter it.
- **Every country needs exactly one score per pillar.** Not zero, not two.
  The upload will tell you exactly which pairs are missing or duplicated if
  you get this wrong.
- **References are optional but recommended.** A score with no references
  still uploads fine — you'll just get a warning on the upload screen as a
  reminder.

## What happens after you upload

Uploading the file **does not** put it live. It's parsed and checked first:

1. If something's wrong (a missing score, a bad link format, a blank
   required field), you'll see exactly what and where — nothing is
   published.
2. If it checks out, you'll see a summary of what changed since the last
   published version — which scores moved, which rationale changed, which
   references were added or removed.
3. You can preview the new version as it will actually appear on the site.
4. Only when you click **Publish** and confirm does the live site update —
   usually within seconds.

Nothing is ever deleted. Every version you've ever uploaded stays available,
so you can always go back to an earlier one.
