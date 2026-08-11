import { computeTextDiff } from "@/lib/text-diff";

export type Diff = {
  scoresChanged: { country: string; pillar: string; from: number; to: number }[];
  rationalesEdited: { country: string; pillar: string }[];
  referencesAdded: { country: string; pillar: string; title: string }[];
  referencesRemoved: { country: string; pillar: string; title: string }[];
  countriesAdded: string[];
  countriesRemoved: string[];
  metaChanged: string[];
};

export type RationaleDiff = { country: string; pillar: string; before: string; after: string };

export function DiffView({ diff, rationaleDiffs }: { diff: Diff | "first_publish"; rationaleDiffs: RationaleDiff[] }) {
  if (diff === "first_publish") {
    return <p className="text-ink-secondary">This is the first publish — there&apos;s nothing to compare against.</p>;
  }

  const hasChanges =
    diff.scoresChanged.length > 0 ||
    diff.rationalesEdited.length > 0 ||
    diff.referencesAdded.length > 0 ||
    diff.referencesRemoved.length > 0 ||
    diff.countriesAdded.length > 0 ||
    diff.countriesRemoved.length > 0 ||
    diff.metaChanged.length > 0;

  if (!hasChanges) {
    return <p className="text-ink-secondary">No changes since the currently published version.</p>;
  }

  const summary = [
    diff.scoresChanged.length > 0 && `${diff.scoresChanged.length} score${diff.scoresChanged.length === 1 ? "" : "s"} changed`,
    diff.rationalesEdited.length > 0 && `${diff.rationalesEdited.length} rationale${diff.rationalesEdited.length === 1 ? "" : "s"} edited`,
    diff.referencesAdded.length > 0 && `${diff.referencesAdded.length} reference${diff.referencesAdded.length === 1 ? "" : "s"} added`,
    diff.referencesRemoved.length > 0 && `${diff.referencesRemoved.length} reference${diff.referencesRemoved.length === 1 ? "" : "s"} removed`,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <p className="font-medium text-ink">{summary.join(" · ")}</p>

      {(diff.countriesAdded.length > 0 || diff.countriesRemoved.length > 0) && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Countries</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {diff.countriesAdded.map((name) => (
              <li key={`added-${name}`} className="text-ink-secondary">
                + {name}
              </li>
            ))}
            {diff.countriesRemoved.map((name) => (
              <li key={`removed-${name}`} className="text-ink-secondary">
                − {name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {diff.scoresChanged.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Scores changed</h3>
          <ul className="mt-1 space-y-1 text-sm text-ink-secondary">
            {diff.scoresChanged.map((change, i) => (
              <li key={i}>
                {change.country} / {change.pillar}: <span className="tabular-nums">{change.from}</span> →{" "}
                <span className="font-semibold tabular-nums text-ink">{change.to}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {rationaleDiffs.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Rationale edited</h3>
          <div className="mt-2 space-y-4">
            {rationaleDiffs.map((change, i) => (
              <div key={i} className="rounded-lg border border-border bg-surface p-3">
                <p className="text-sm font-medium text-ink">
                  {change.country} / {change.pillar}
                </p>
                <p className="mt-1 text-sm leading-relaxed">
                  {computeTextDiff(change.before, change.after).map((op, j) => {
                    if (op.type === "same") return <span key={j}>{op.text}</span>;
                    if (op.type === "removed") {
                      return (
                        <del key={j} className="text-ink-muted line-through">
                          {op.text}
                        </del>
                      );
                    }
                    return (
                      <ins key={j} className="font-medium text-ink underline decoration-2 underline-offset-2">
                        {op.text}
                      </ins>
                    );
                  })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(diff.referencesAdded.length > 0 || diff.referencesRemoved.length > 0) && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">References</h3>
          <ul className="mt-1 space-y-1 text-sm text-ink-secondary">
            {diff.referencesAdded.map((ref, i) => (
              <li key={`added-${i}`}>
                + {ref.country} / {ref.pillar}: {ref.title}
              </li>
            ))}
            {diff.referencesRemoved.map((ref, i) => (
              <li key={`removed-${i}`}>
                − {ref.country} / {ref.pillar}: {ref.title}
              </li>
            ))}
          </ul>
        </div>
      )}

      {diff.metaChanged.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Other changes</h3>
          <p className="mt-1 text-sm text-ink-secondary">{diff.metaChanged.join(", ")}</p>
        </div>
      )}
    </div>
  );
}
