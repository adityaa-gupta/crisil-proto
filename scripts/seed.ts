// Parses template/index-data-template.xlsx and publishes it as the first
// snapshot, so a fresh clone has a working, published dataset immediately.
// Run with `npm run seed`.
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { parseWorkbook } from "../lib/parse-excel";
import { validateWorkbook, computeDiff, sha256 } from "../lib/validate";

// Unlike `next dev`/`next build`, a plain `node` invocation never loads
// .env.local on its own — this is what makes `npm run seed` pick up the
// same environment the app itself uses. Must run before lib/mongo.ts or
// lib/storage.ts are imported, since both read env vars at module load
// time, so those imports are deferred (below) until after this call.
loadEnvConfig(process.cwd());

const TEMPLATE_PATH = path.join(process.cwd(), "template", "index-data-template.xlsx");
const SEEDED_BY = "seed-script";
const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function main() {
  const { allocateVersion, createDraft, publish, findPublished, ensureIndexes } = await import("../lib/snapshots");
  const { uploadBlob } = await import("../lib/storage");

  const filename = path.basename(TEMPLATE_PATH);
  const buffer = fs.readFileSync(TEMPLATE_PATH);

  const parsed = await parseWorkbook(buffer);
  if (!parsed.ok) {
    console.error(`Could not read the template: ${parsed.error}`);
    process.exitCode = 1;
    return;
  }

  const result = validateWorkbook(parsed.workbook);
  if (!result.passed) {
    console.error(`The template failed validation (${result.errors.length} error(s)):`);
    for (const error of result.errors) {
      console.error(` - [${error.tab ?? "?"}${error.row ? ` row ${error.row}` : ""}] ${error.message}`);
    }
    process.exitCode = 1;
    return;
  }
  if (result.warnings.length > 0) {
    console.log(`${result.warnings.length} warning(s):`);
    for (const warning of result.warnings) {
      console.log(` - ${warning.message}`);
    }
  }

  await ensureIndexes();

  const published = await findPublished();
  const diff = computeDiff(result.payload, published?.payload ?? null);

  const version = await allocateVersion();
  const blobPath = `snapshots/v${version}/${filename}`;

  // Write the file to blob storage before creating the Mongo document, so a
  // snapshot can never reference a blob that doesn't exist — TECH_SPEC.md §5.
  await uploadBlob(blobPath, buffer, XLSX_CONTENT_TYPE);

  await createDraft({
    version,
    as_of: result.payload.meta.as_of,
    created_by: SEEDED_BY,
    source_file: {
      filename,
      size_bytes: buffer.byteLength,
      checksum: sha256(buffer),
      container: process.env.AZURE_STORAGE_CONTAINER ?? "index-uploads",
      blob_path: blobPath,
      uploaded_at: new Date(),
    },
    validation: { passed: true, errors: [], warnings: result.warnings },
    diff_from_published: diff,
    payload: result.payload,
  });

  const publishedSnapshot = await publish(version, SEEDED_BY);
  console.log(`Published snapshot version ${publishedSnapshot.version} (as_of ${publishedSnapshot.as_of}).`);
}

// A one-off script, unlike the live app — close the cached client so the
// process can exit instead of hanging on the open connection.
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const { clientPromise } = await import("../lib/mongo");
    const client = await clientPromise;
    await client.close();
  });
