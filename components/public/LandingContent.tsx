import { Suspense } from "react";
import type { Payload } from "@/lib/schema";
import { KpiStats } from "@/components/public/KpiStats";
import { ScoreMatrix } from "@/components/public/ScoreMatrix";
import { Legend } from "@/components/public/Legend";
import { BandDistributionChart } from "@/components/public/BandDistributionChart";
import { ScoreDrawer } from "@/components/public/ScoreDrawer";

// Shared by the public landing page and the admin preview — TECH_SPEC.md
// §3: "Do not fork the rendering code."
export function LandingContent({ payload, basePath = "" }: { payload: Payload; basePath?: string }) {
  return (
    <div className="space-y-10">
      <p className="max-w-3xl text-lg leading-relaxed text-ink-secondary">{payload.meta.intro}</p>

      <KpiStats payload={payload} />

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <ScoreMatrix payload={payload} basePath={basePath} />
      </div>

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Score bands</h2>
        <div className="mt-3">
          <Legend bands={payload.meta.score_bands} />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Score distribution</h2>
        <div className="mt-4">
          <BandDistributionChart payload={payload} />
        </div>
      </div>

      {/* Suspense only around the drawer, which renders null in the common
          (no ?country=&pillar=) case — nothing visible is deferred here,
          unlike gating the matrix/header behind useSearchParams. */}
      <Suspense>
        <ScoreDrawer payload={payload} basePath={basePath} />
      </Suspense>
    </div>
  );
}
