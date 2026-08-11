import { notFound } from "next/navigation";
import { getPublishedSnapshot } from "@/lib/snapshots";
import { EmptyState } from "@/components/ui/EmptyState";
import { CountryContent } from "@/components/public/CountryContent";

export async function generateStaticParams() {
  const snapshot = await getPublishedSnapshot();
  if (!snapshot) return [];
  return snapshot.payload.countries.map((country) => ({ slug: country.slug }));
}

export default async function CountryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snapshot = await getPublishedSnapshot();
  if (!snapshot) {
    return <EmptyState />;
  }

  const country = snapshot.payload.countries.find((c) => c.slug === slug);
  if (!country) {
    notFound();
  }

  return <CountryContent payload={snapshot.payload} country={country} />;
}
