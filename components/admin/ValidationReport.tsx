type Issue = { code: string; message: string; tab?: string; row?: number; column?: string };

export function ValidationReport({ errors, warnings }: { errors: Issue[]; warnings: Issue[] }) {
  const byTab = new Map<string, Issue[]>();
  for (const error of errors) {
    const tab = error.tab ?? "general";
    byTab.set(tab, [...(byTab.get(tab) ?? []), error]);
  }

  return (
    <div className="space-y-6">
      {errors.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            {errors.length} problem{errors.length === 1 ? "" : "s"} found — nothing was saved
          </h2>
          <div className="mt-3 space-y-4">
            {[...byTab.entries()].map(([tab, issues]) => (
              <div key={tab} className="rounded-lg border border-border bg-surface p-4">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{tab}</h3>
                <ul className="mt-2 space-y-2">
                  {issues.map((issue, i) => (
                    <li key={i} className="text-sm text-ink-secondary">
                      {issue.row !== undefined && (
                        <span className="font-medium text-ink">Row {issue.row}</span>
                      )}
                      {issue.column !== undefined && <span className="text-ink-muted"> · {issue.column}</span>}
                      {(issue.row !== undefined || issue.column !== undefined) && ": "}
                      {issue.message}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {warnings.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            {warnings.length} warning{warnings.length === 1 ? "" : "s"}
          </h2>
          <p className="text-sm text-ink-muted">These don&apos;t block publishing.</p>
          <ul className="mt-2 space-y-1">
            {warnings.map((warning, i) => (
              <li key={i} className="text-sm text-ink-secondary">
                {warning.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
