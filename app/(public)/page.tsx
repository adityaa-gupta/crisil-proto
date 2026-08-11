import { getPublishedSnapshot } from "@/lib/snapshots";
import { EmptyState } from "@/components/ui/EmptyState";
import { LandingContent } from "@/components/public/LandingContent";

export default async function LandingPage() {
  const snapshot = await getPublishedSnapshot();
  if (!snapshot) {
    return <EmptyState />;
  }
  return <LandingContent payload={snapshot.payload} />;
}
