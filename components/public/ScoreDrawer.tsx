"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { bandFor } from "@/lib/bands";
import type { Payload, Pillar } from "@/lib/schema";
import { ScoreBadge } from "@/components/ui/ScoreBadge";

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// FLOW.md: deep-linkable via ?country=&pillar=, a slide-over drawer (not a
// page) with the matrix visible behind it. Read entirely from the client-side
// URL (useSearchParams), not a server-side `searchParams` prop — the page
// this renders on is statically cached (TECH_SPEC.md §3), so drawer state
// can never be part of what gets prerendered.
export function ScoreDrawer({ payload, basePath = "" }: { payload: Payload; basePath?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const countryId = searchParams.get("country");
  const pillarId = searchParams.get("pillar");
  const isOpen = Boolean(countryId && pillarId);

  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const bands = payload.meta.score_bands;
  const pillarsSorted = [...payload.pillars].sort((a, b) => a.display_order - b.display_order);
  const country = payload.countries.find((c) => c.country_id === countryId);
  const pillarIndex = pillarsSorted.findIndex((p) => p.pillar_id === pillarId);
  const pillar = pillarIndex >= 0 ? pillarsSorted[pillarIndex] : undefined;
  const score =
    country && pillar
      ? payload.scores.find((s) => s.country_id === country.country_id && s.pillar_id === pillar.pillar_id)
      : undefined;
  const band = score ? bandFor(score.score, bands) : undefined;

  const canShow = isOpen && country && pillar && score && band;

  function navigateTo(nextCountryId: string, nextPillarId: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("country", nextCountryId);
    params.set("pillar", nextPillarId);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function close() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("country");
    params.delete("pillar");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function goToPillar(target: Pillar) {
    if (!country) return;
    navigateTo(country.country_id, target.pillar_id);
  }

  useEffect(() => {
    if (canShow) {
      previouslyFocused.current = document.activeElement as HTMLElement | null;
      dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (previouslyFocused.current) {
      previouslyFocused.current.focus();
      previouslyFocused.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canShow]);

  useEffect(() => {
    if (!canShow) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const container = dialogRef.current;
      if (!container) return;
      const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canShow, countryId, pillarId]);

  if (!canShow) return null;

  const previousPillar = pillarIndex > 0 ? pillarsSorted[pillarIndex - 1] : undefined;
  const nextPillar = pillarIndex < pillarsSorted.length - 1 ? pillarsSorted[pillarIndex + 1] : undefined;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-ink/30" onClick={close} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="score-drawer-heading"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto bg-surface p-6 shadow-xl motion-safe:transition-transform"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-ink-muted">{country.name}</p>
            <h2 id="score-drawer-heading" className="font-display text-xl font-semibold text-ink">
              {pillar.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            data-autofocus
            className="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink hover:bg-page"
          >
            Close
          </button>
        </div>

        <div className="mt-4">
          <ScoreBadge score={score.score} band={band} bands={bands} size="lg" />
          <p className="mt-1 text-sm text-ink-muted">
            Scale: {payload.meta.score_min}–{payload.meta.score_max}
          </p>
        </div>

        <p className="mt-6 text-ink-secondary">{score.rationale}</p>

        {score.references.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">References</h3>
            <ul className="mt-2 space-y-3">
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
                  <p className="text-ink-muted">
                    {reference.publisher}
                    {reference.published_date ? ` · ${reference.published_date}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-8">
          <button
            type="button"
            onClick={() => previousPillar && goToPillar(previousPillar)}
            disabled={!previousPillar}
            className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:bg-page"
          >
            ← Previous
          </button>
          <Link
            href={`${basePath}/country/${country.slug}`}
            className="text-sm font-medium text-focus underline underline-offset-2"
          >
            View full country page
          </Link>
          <button
            type="button"
            onClick={() => nextPillar && goToPillar(nextPillar)}
            disabled={!nextPillar}
            className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:bg-page"
          >
            Next →
          </button>
        </div>
      </div>
    </>
  );
}
