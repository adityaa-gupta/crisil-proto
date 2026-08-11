import { notFound } from "next/navigation";
import { getByVersion, findPublished } from "@/lib/snapshots";
import { computeDiff, findRationaleChanges } from "@/lib/validate";
import { PreviewChrome } from "@/components/admin/PreviewChrome";
import { CountryContent } from "@/components/public/CountryContent";

export const dynamic = "force-dynamic";

export default async function PreviewCountryPage({
  params,
}: {
  params: Promise<{ version: string; slug: string }>;
}) {
  const { version: versionParam, slug } = await params;
  const version = Number(versionParam);
  if (!Number.isInteger(version)) {
    notFound();
  }

  const snapshot = await getByVersion(version);
  if (!snapshot) {
    notFound();
  }

  const country = snapshot.payload.countries.find((c) => c.slug === slug);
  if (!country) {
    notFound();
  }

  const published = await findPublished();
  const diff = computeDiff(snapshot.payload, published?.payload ?? null);
  const rationaleDiffs = findRationaleChanges(snapshot.payload, published?.payload ?? null);

  return (
    <PreviewChrome version={version} payload={snapshot.payload} diff={diff} rationaleDiffs={rationaleDiffs}>
      <CountryContent payload={snapshot.payload} country={country} basePath={`/admin/preview/${version}`} />
    </PreviewChrome>
  );
}
