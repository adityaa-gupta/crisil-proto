import { listSnapshots } from "@/lib/snapshots";
import { SnapshotTable } from "@/components/admin/SnapshotTable";

// Never cached — a draft must never leak into a cached response. TECH_SPEC.md §3.
export const dynamic = "force-dynamic";

export default async function AdminSnapshotListPage() {
  const snapshots = await listSnapshots();
  return <SnapshotTable snapshots={snapshots} />;
}
