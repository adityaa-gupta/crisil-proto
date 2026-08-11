import type { Payload } from "@/lib/schema";
import { Markdown } from "@/components/ui/Markdown";
import { Legend } from "@/components/public/Legend";

// Shared by the public methodology page and the admin preview —
// TECH_SPEC.md §3: "Do not fork the rendering code."
export function MethodologyContent({ payload }: { payload: Payload }) {
  const { meta, pillars } = payload;
  const weightedPillars = pillars.some((p) => p.weight != null);

  return (
    <div className="max-w-3xl space-y-10">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink">Methodology</h1>
        <p className="mt-1 text-sm text-ink-muted">{meta.index_name}</p>
      </div>

      <section>
        <Markdown content={meta.methodology.framework} />
      </section>

      <section>
        <Markdown content={meta.methodology.scoring} />
        <div className="mt-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Score bands</h3>
          <div className="mt-2">
            <Legend bands={meta.score_bands} />
          </div>
        </div>
        {weightedPillars && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Pillar weights</h3>
            <ul className="mt-2 space-y-1 text-sm text-ink-secondary">
              {[...pillars]
                .sort((a, b) => a.display_order - b.display_order)
                .map((pillar) => (
                  <li key={pillar.pillar_id}>
                    {pillar.name}: {pillar.weight ?? "—"}
                  </li>
                ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <Markdown content={meta.methodology.sources} />
        <p className="mt-2 text-sm text-ink-muted">Data as of {meta.as_of}.</p>
      </section>

      <section>
        <Markdown content={meta.methodology.assumptions} />
      </section>

      <section className="border-t border-border pt-6">
        <h2 className="font-display text-lg font-semibold text-ink">Disclaimer</h2>
        <p className="mt-2 text-sm text-ink-secondary">{meta.disclaimer}</p>
      </section>
    </div>
  );
}
