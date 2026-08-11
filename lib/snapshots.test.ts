import test from "node:test";
import assert from "node:assert/strict";

// This suite exercises lib/snapshots.ts against a real MongoDB replica set —
// publish() uses a multi-document transaction (TECH_SPEC.md §6), which a
// standalone mongod does not support. MongoDB Atlas (the stated hosting
// target) is always a replica set, so this is the real production topology,
// not a test-only stretch. Skips automatically when no database is
// configured, so `npm test` still runs everywhere.
const canRunAgainstMongo = Boolean(process.env.MONGODB_URI);

test("lib/snapshots.ts against a live replica set", { skip: !canRunAgainstMongo }, async (t) => {
  const { clientPromise, getDb } = await import("./mongo");
  const snapshots = await import("./snapshots");
  const { validateWorkbook } = await import("./validate");
  const { buildValidWorkbook } = await import("./__fixtures__/valid-workbook");

  const db = await getDb();
  await db.collection("snapshots").deleteMany({});
  await db.collection("counters").deleteMany({});

  const result = validateWorkbook(buildValidWorkbook());
  assert.equal(result.passed, true);
  if (!result.passed) return;

  await t.test("createDraft allocates monotonic versions and stores a draft", async () => {
    const version1 = await snapshots.allocateVersion();
    const draft1 = await snapshots.createDraft({
      version: version1,
      as_of: result.payload.meta.as_of,
      created_by: "analyst@example.com",
      source_file: {
        filename: "index.xlsx",
        size_bytes: 1234,
        checksum: "sha256:deadbeef",
        container: "index-uploads",
        blob_path: "snapshots/v1/index.xlsx",
        uploaded_at: new Date(),
      },
      validation: { passed: true, errors: [], warnings: result.warnings },
      diff_from_published: "first_publish",
      payload: result.payload,
    });
    assert.equal(draft1.status, "draft");
    assert.equal(draft1.version, 1);

    const version2 = await snapshots.allocateVersion();
    const draft2 = await snapshots.createDraft({
      version: version2,
      as_of: result.payload.meta.as_of,
      created_by: "analyst@example.com",
      source_file: {
        filename: "index-2.xlsx",
        size_bytes: 1234,
        checksum: "sha256:deadbeef2",
        container: "index-uploads",
        blob_path: "snapshots/v2/index-2.xlsx",
        uploaded_at: new Date(),
      },
      validation: { passed: true, errors: [], warnings: [] },
      diff_from_published: "first_publish",
      payload: result.payload,
    });
    assert.equal(draft2.version, 2);
  });

  await t.test("findPublished returns null until something is published", async () => {
    assert.equal(await snapshots.findPublished(), null);
  });

  await t.test("publish sets the pointer and archives the prior published snapshot", async () => {
    const published1 = await snapshots.publish(1, "editor@example.com");
    assert.equal(published1.status, "published");
    assert.equal(published1.published_by, "editor@example.com");
    assert.ok(published1.published_at instanceof Date);

    const foundPublished = await snapshots.findPublished();
    assert.equal(foundPublished?.version, 1);

    const published2 = await snapshots.publish(2, "editor2@example.com");
    assert.equal(published2.status, "published");

    const archived1 = await snapshots.getByVersion(1);
    assert.equal(archived1?.status, "archived");

    const stillOnlyOnePublished = (await snapshots.listSnapshots()).filter((s) => s.status === "published");
    assert.equal(stillOnlyOnePublished.length, 1);
    assert.equal(stillOnlyOnePublished[0].version, 2);
  });

  await t.test("listSnapshots returns newest version first", async () => {
    const list = await snapshots.listSnapshots();
    assert.deepEqual(
      list.map((s) => s.version),
      [2, 1]
    );
  });

  await t.test("publishing the same version twice is a harmless no-op", async () => {
    const before = await snapshots.getByVersion(2);
    const republished = await snapshots.publish(2, "editor3@example.com");
    assert.equal(republished.published_by, before?.published_by);
  });

  const client = await clientPromise;
  await client.close();
});
