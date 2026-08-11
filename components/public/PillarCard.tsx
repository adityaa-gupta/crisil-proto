import { bandFor } from "@/lib/bands";
import type { Pillar, Score, ScoreBand } from "@/lib/schema";
import { ScoreBadge } from "@/components/ui/ScoreBadge";

// Native <details>/<summary> gives expand/collapse with no JS: keyboard and
// screen-reader support come from the browser rather than hand-rolled ARIA.
export function PillarCard({ pillar, score, bands }: { pillar: Pillar; score: Score | undefined; bands: ScoreBand[] }) {
  const band = score ? bandFor(score.score, bands) : undefined;

  return (
    <details className="rounded-xl border border-border bg-surface p-5 shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
        <span className="font-display text-lg font-semibold text-ink">{pillar.name}</span>
        {score && band ? (
          <ScoreBadge score={score.score} band={band} bands={bands} />
        ) : (
          <span className="text-ink-muted">—</span>
        )}
      </summary>
      {score && band ? (
        <div className="mt-4 space-y-4">
          <p className="text-ink-secondary">{score.rationale}</p>
          {score.references.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">References</h3>
              <ul className="mt-2 space-y-2">
                {score.references.map((reference) => (
                  <li key={reference.url} className="text-sm">
                    <a
                      href={reference.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-focus underline underline-offset-2"
                    >
                      {reference.title}
                    </a>
                    <span className="text-ink-muted">
                      {" "}
                      — {reference.publisher}
                      {reference.published_date ? `, ${reference.published_date}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-4 text-ink-muted">No score recorded for this pillar.</p>
      )}
    </details>
  );
}
