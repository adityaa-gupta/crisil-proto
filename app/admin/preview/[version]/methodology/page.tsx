import { notFound } from "next/navigation";
import { getByVersion, findPublished } from "@/lib/snapshots";
import { computeDiff, findRationaleChanges } from "@/lib/validate";
import { PreviewChrome } from "@/components/admin/PreviewChrome";
import { MethodologyContent } from "@/components/public/MethodologyContent";

export const dynamic = "force-dynamic";

export default async function PreviewMethodologyPage({ params }: { params: Promise<{ version: string }> }) {
  const { version: versionParam } = await params;
  const version = Number(versionParam);
  if (!Number.isInteger(version)) {
    notFound();
  }

  const snapshot = await getByVersion(version);
  if (!snapshot) {
    notFound();
  }

  const published = await findPublished();
  const diff = computeDiff(snapshot.payload, published?.payload ?? null);
  const rationaleDiffs = findRationaleChanges(snapshot.payload, published?.payload ?? null);

  return (
    <PreviewChrome version={version} payload={snapshot.payload} diff={diff} rationaleDiffs={rationaleDiffs}>
      <MethodologyContent payload={snapshot.payload} />
    </PreviewChrome>
  );
}
