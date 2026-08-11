import { ObjectId } from "mongodb";
import { unstable_cache } from "next/cache";
import { clientPromise, getDb } from "./mongo";
import type { Payload, DiffResult } from "./schema";
import type { ValidationIssue } from "./validate";

export type SnapshotStatus = "draft" | "published" | "archived";

export type SourceFile = {
  filename: string;
  size_bytes: number;
  checksum: string;
  container: string;
  blob_path: string;
  uploaded_at: Date;
};

export type ValidationSummary = {
  passed: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
};

export type SnapshotDoc = {
  _id: ObjectId;
  version: number;
  as_of: string;
  status: SnapshotStatus;
  created_at: Date;
  created_by: string;
  published_at: Date | null;
  published_by: string | null;
  source_file: SourceFile;
  validation: ValidationSummary;
  diff_from_published: DiffResult;
  payload: Payload;
};

export type CreateDraftInput = {
  version: number;
  as_of: string;
  created_by: string;
  source_file: SourceFile;
  validation: ValidationSummary;
  diff_from_published: DiffResult;
  payload: Payload;
};

const SNAPSHOTS_COLLECTION = "snapshots";
const COUNTERS_COLLECTION = "counters";
const VERSION_COUNTER_ID = "snapshot_version";

async function getSnapshotsCollection() {
  const db = await getDb();
  return db.collection<SnapshotDoc>(SNAPSHOTS_COLLECTION);
}

// Allocated by atomic increment on a dedicated counter document, per
// DATA_MODEL.md §3 — never by counting existing documents, which would
// reuse a number if a document were ever removed. Exported and called
// before createDraft so the caller can write the blob (whose path embeds
// the version) before the snapshot document is created — see TECH_SPEC.md
// §5: "every snapshot points at a blob that exists".
export async function allocateVersion(): Promise<number> {
  const db = await getDb();
  const counters = db.collection<{ _id: string; seq: number }>(COUNTERS_COLLECTION);
  const result = await counters.findOneAndUpdate(
    { _id: VERSION_COUNTER_ID },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  if (!result) {
    throw new Error("Failed to allocate a snapshot version");
  }
  return result.seq;
}

export async function ensureIndexes(): Promise<void> {
  const collection = await getSnapshotsCollection();
  await collection.createIndex({ version: -1 }, { unique: true });
  await collection.createIndex({ status: 1, version: -1 });
  await collection.createIndex({ as_of: 1, version: -1 });
}

export async function createDraft(input: CreateDraftInput): Promise<SnapshotDoc> {
  const collection = await getSnapshotsCollection();
  const doc: SnapshotDoc = {
    _id: new ObjectId(),
    version: input.version,
    as_of: input.as_of,
    status: "draft",
    created_at: new Date(),
    created_by: input.created_by,
    published_at: null,
    published_by: null,
    source_file: input.source_file,
    validation: input.validation,
    diff_from_published: input.diff_from_published,
    payload: input.payload,
  };
  await collection.insertOne(doc);
  return doc;
}

export async function listSnapshots(): Promise<SnapshotDoc[]> {
  const collection = await getSnapshotsCollection();
  return collection.find({}).sort({ version: -1 }).toArray();
}

export async function getByVersion(version: number): Promise<SnapshotDoc | null> {
  const collection = await getSnapshotsCollection();
  return collection.findOne({ version });
}

export async function findPublished(): Promise<SnapshotDoc | null> {
  const collection = await getSnapshotsCollection();
  return collection.findOne({ status: "published" });
}

// Public pages read through this cached accessor, never findPublished()
// directly — Mongo is not in the public request path (TECH_SPEC.md §3).
// Publishing calls revalidateTag('index-data') to invalidate it.
export const getPublishedSnapshot = unstable_cache(
  async () => findPublished(),
  ["published-snapshot"],
  { tags: ["index-data"] }
);

// Atomic: the currently published snapshot (if any) moves to archived and
// the target snapshot becomes published in one transaction, so a reader can
// never observe zero or two published snapshots. See TECH_SPEC.md §6.
// revalidateTag('index-data') is deliberately not called here — that is a
// Next.js request-scoped concern, triggered by the route handler that calls
// this function, not by this data-access module.
export async function publish(version: number, publishedBy: string): Promise<SnapshotDoc> {
  const client = await clientPromise;
  const collection = await getSnapshotsCollection();
  const session = client.startSession();

  try {
    let result: SnapshotDoc | null = null;

    await session.withTransaction(async () => {
      const target = await collection.findOne({ version }, { session });
      if (!target) {
        throw new Error(`Snapshot version ${version} does not exist`);
      }
      if (target.status === "published") {
        result = target;
        return;
      }

      await collection.updateMany(
        { status: "published" },
        { $set: { status: "archived" } },
        { session }
      );

      const published_at = new Date();
      await collection.updateOne(
        { version },
        { $set: { status: "published", published_at, published_by: publishedBy } },
        { session }
      );

      result = await collection.findOne({ version }, { session });
    });

    if (!result) {
      throw new Error("Publish transaction did not complete");
    }
    return result;
  } finally {
    await session.endSession();
  }
}
