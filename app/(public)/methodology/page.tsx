import { getPublishedSnapshot } from "@/lib/snapshots";
import { EmptyState } from "@/components/ui/EmptyState";
import { MethodologyContent } from "@/components/public/MethodologyContent";

export default async function MethodologyPage() {
  const snapshot = await getPublishedSnapshot();
  if (!snapshot) {
    return <EmptyState />;
  }
  return <MethodologyContent payload={snapshot.payload} />;
}
