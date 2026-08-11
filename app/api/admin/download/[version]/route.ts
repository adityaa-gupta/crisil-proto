import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getByVersion } from "@/lib/snapshots";
import { blobExists, getDownloadUrl } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ version: string }> }) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { version: versionParam } = await params;
  const version = Number(versionParam);
  if (!Number.isInteger(version)) {
    return NextResponse.json({ error: "Invalid version." }, { status: 400 });
  }

  const snapshot = await getByVersion(version);
  if (!snapshot) {
    return NextResponse.json({ error: "Snapshot not found." }, { status: 404 });
  }

  // FLOW.md §5: a lost file must not break the data — the snapshot itself
  // still renders and publishes normally even if its source file is gone.
  const exists = await blobExists(snapshot.source_file.blob_path);
  if (!exists) {
    return NextResponse.json(
      { error: "The source file for this version is no longer available." },
      { status: 404 }
    );
  }

  const url = await getDownloadUrl(snapshot.source_file.blob_path);
  return NextResponse.redirect(url);
}
