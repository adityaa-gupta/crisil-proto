import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseWorkbook } from "@/lib/parse-excel";
import { validateWorkbook, computeDiff, findRationaleChanges, sha256 } from "@/lib/validate";
import { uploadBlob } from "@/lib/storage";
import { allocateVersion, createDraft, findPublished, type SnapshotDoc } from "@/lib/snapshots";
import { MAX_UPLOAD_SIZE_BYTES } from "@/lib/upload-constants";

export const dynamic = "force-dynamic";

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// TECH_SPEC.md §3: route handlers check the session themselves — never rely
// on middleware alone for authorisation.
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The request body could not be read." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return NextResponse.json({ error: "The file must be an .xlsx workbook." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return NextResponse.json(
      { error: `The file is too large — the limit is ${Math.floor(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024))}MB.` },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const parsed = await parseWorkbook(buffer);
  if (!parsed.ok) {
    await storeRejected(buffer, file.name);
    return NextResponse.json(
      { passed: false, errors: [{ code: "unreadable_workbook", message: parsed.error }], warnings: [] },
      { status: 422 }
    );
  }

  const result = validateWorkbook(parsed.workbook);
  if (!result.passed) {
    await storeRejected(buffer, file.name);
    return NextResponse.json({ passed: false, errors: result.errors, warnings: [] }, { status: 422 });
  }

  // FLOW.md §5: blob storage unreachable during upload must fail before
  // anything is written to Mongo, with no orphaned snapshot.
  let published: SnapshotDoc | null;
  let version: number;
  try {
    published = await findPublished();
    version = await allocateVersion();
    await uploadBlob(`snapshots/v${version}/${file.name}`, buffer, XLSX_CONTENT_TYPE);
  } catch {
    return NextResponse.json(
      { passed: false, errors: [{ code: "storage_unreachable", message: "Could not reach file storage. Nothing was saved — try again." }], warnings: [] },
      { status: 502 }
    );
  }

  const checksum = sha256(buffer);
  const warnings = [...result.warnings];
  if (published?.source_file.checksum === checksum) {
    warnings.push({ code: "unchanged_file", message: "This file appears identical to the currently published version." });
  }

  const diff = computeDiff(result.payload, published?.payload ?? null);
  const rationaleDiffs = findRationaleChanges(result.payload, published?.payload ?? null);
  const blobPath = `snapshots/v${version}/${file.name}`;

  const draft = await createDraft({
    version,
    as_of: result.payload.meta.as_of,
    created_by: session.user.email,
    source_file: {
      filename: file.name,
      size_bytes: file.size,
      checksum,
      container: process.env.AZURE_STORAGE_CONTAINER ?? "index-uploads",
      blob_path: blobPath,
      uploaded_at: new Date(),
    },
    validation: { passed: true, errors: [], warnings },
    diff_from_published: diff,
    payload: result.payload,
  });

  return NextResponse.json({ passed: true, version: draft.version, warnings, diff, rationaleDiffs });
}

// A rejected upload has no version number yet, hence the UUID prefix —
// TECH_SPEC.md §7. Kept under a 30-day lifecycle rule at the storage-account
// level (not application code) so it doesn't accumulate. Best-effort: if
// storage is unreachable here too, the validation report the admin actually
// needs still goes out rather than failing on the archival copy.
async function storeRejected(buffer: Buffer, filename: string): Promise<void> {
  try {
    await uploadBlob(`rejected/${randomUUID()}/${filename}`, buffer, XLSX_CONTENT_TYPE);
  } catch (error) {
    console.error("Failed to store rejected upload", error);
  }
}
