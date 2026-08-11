# Country Index Dashboard

A public-facing dashboard publishing a country index (currently placeholder
data — see `docs/CONTEXT.md`). Editors upload a monthly Excel workbook through
an admin area; uploads are validated, previewed, and published as immutable,
versioned snapshots. Public pages are statically rendered from the published
snapshot and never read the database live.

Full specification: `docs/CONTEXT.md`, `docs/FLOW.md`, `docs/DATA_MODEL.md`,
`docs/TECH_SPEC.md`, `docs/BUILD_PLAN.md`. Working rules for this repo:
`CLAUDE.md`.

## Status

Phase 4 (auth and admin shell) complete: `/admin` is guarded by both
middleware and an independent per-layout session check, sign-in is a
Credentials-provider form at `/login` (bcrypt-hashed password), and the
admin snapshot list renders real data with its empty state. Upload,
preview, and publish (Phases 5–6) don't exist yet — `npm run seed` is
currently the only way to publish a snapshot, and the list's Preview/Publish/
Download actions link to routes those phases will build. Deployment
instructions will be filled in as the remaining build phases land (see
`docs/BUILD_PLAN.md` §7).

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in MongoDB and Azure Storage credentials
npm run dev
```

## Scripts

```bash
npm test                 # unit tests (lib/*.test.ts, via node:test)
npm run generate-template # regenerate template/index-data-template.xlsx
npm run seed              # parse the template and publish it as version 1
```

`npm run seed` requires `MONGODB_URI`, `MONGODB_DB`,
`AZURE_STORAGE_CONNECTION_STRING`, and `AZURE_STORAGE_CONTAINER` to be set
(a local MongoDB replica set and an Azurite container work for this —
publishing needs a replica set because it runs inside a transaction).

## Out of scope for v1

Month-on-month trend charts, country comparison / side-by-side view, PDF/CSV
export, multi-language support, a public API, automated file-watching
(SharePoint/Drive), email/Teams approval workflow.
