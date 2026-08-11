import Link from "next/link";
import type { SnapshotDoc, SnapshotStatus } from "@/lib/snapshots";

function StatusBadge({ status }: { status: SnapshotStatus }) {
  if (status === "published") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-focus px-2.5 py-0.5 text-xs font-medium text-white">
        Published
      </span>
    );
  }
  return <span className="text-sm capitalize text-ink-secondary">{status}</span>;
}

function validationSummary(snapshot: SnapshotDoc): string {
  if (!snapshot.validation.passed) {
    // Invariant: a failed validation never becomes a stored snapshot
    // (FLOW.md §2 "Upload" step 3) — this branch exists only so the
    // display logic is total, not because it's expected to render.
    return "Not validated";
  }
  const count = snapshot.validation.warnings.length;
  return count > 0 ? `Passed with ${count} warning${count === 1 ? "" : "s"}` : "Passed";
}

export function SnapshotTable({ snapshots }: { snapshots: SnapshotDoc[] }) {
  if (snapshots.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-10 text-center">
        <p className="text-ink-secondary">No data uploaded yet. Upload the first monthly file to get started.</p>
        <Link
          href="/admin/upload"
          className="mt-4 inline-block rounded-md bg-focus px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Upload the monthly file
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-ink">Snapshots</h1>
        <Link
          href="/admin/upload"
          className="rounded-md bg-focus px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Upload the monthly file
        </Link>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="p-3 font-semibold text-ink">
                Version
              </th>
              <th scope="col" className="p-3 font-semibold text-ink">
                Period
              </th>
              <th scope="col" className="p-3 font-semibold text-ink">
                Status
              </th>
              <th scope="col" className="p-3 font-semibold text-ink">
                Uploaded
              </th>
              <th scope="col" className="p-3 font-semibold text-ink">
                By
              </th>
              <th scope="col" className="p-3 font-semibold text-ink">
                Validation
              </th>
              <th scope="col" className="p-3 font-semibold text-ink">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {snapshots.map((snapshot) => (
              <tr key={snapshot.version} className="border-b border-border last:border-0">
                <td className="p-3 font-medium tabular-nums text-ink">{snapshot.version}</td>
                <td className="p-3 text-ink-secondary">{snapshot.as_of}</td>
                <td className="p-3">
                  <StatusBadge status={snapshot.status} />
                </td>
                <td className="p-3 text-ink-secondary">
                  {snapshot.created_at.toLocaleString()}
                  <div className="text-xs text-ink-muted">{snapshot.source_file.filename}</div>
                </td>
                <td className="p-3 text-ink-secondary">{snapshot.created_by}</td>
                <td className="p-3 text-ink-secondary">{validationSummary(snapshot)}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-3">
                    {/* Publish (with its required confirmation + diff) lives
                        on the preview screen, per FLOW.md §2 — there's no
                        one-click publish directly from this list. */}
                    <Link
                      href={`/admin/preview/${snapshot.version}`}
                      className="font-medium text-focus underline underline-offset-2"
                    >
                      Preview
                    </Link>
                    <a
                      href={`/api/admin/download/${snapshot.version}`}
                      className="font-medium text-focus underline underline-offset-2"
                    >
                      Download
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
