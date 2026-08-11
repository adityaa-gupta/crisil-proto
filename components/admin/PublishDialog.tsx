"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DiffView, type Diff, type RationaleDiff } from "./DiffView";

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// FLOW.md §2: "Requires a confirmation step that shows the diff against
// what is currently live." This is the one place a snapshot actually goes
// live — deliberately styled and gated differently from Preview, which has
// no side effects.
export function PublishDialog({
  version,
  diff,
  rationaleDiffs,
}: {
  version: number;
  diff: Diff | "first_publish";
  rationaleDiffs: RationaleDiff[];
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [state, setState] = useState<{ status: "idle" } | { status: "publishing" } | { status: "error"; message: string }>({
    status: "idle",
  });
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previouslyFocused.current = document.activeElement as HTMLElement | null;
      dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else {
      previouslyFocused.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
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
  }, [isOpen]);

  async function confirmPublish() {
    setState({ status: "publishing" });
    try {
      const response = await fetch("/api/admin/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version }),
      });
      const body = await response.json();
      if (!response.ok) {
        setState({ status: "error", message: body.error ?? "Publish failed." });
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setState({ status: "error", message: "Could not reach the server. Check your connection and try again." });
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-md bg-focus px-4 py-2 text-sm font-medium text-white hover:opacity-90"
      >
        Publish
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/30" onClick={() => setIsOpen(false)} aria-hidden="true" />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-dialog-heading"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-lg bg-surface p-6 shadow-xl">
              <h2 id="publish-dialog-heading" className="font-display text-xl font-semibold text-ink">
                Publish version {version}?
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                This changes what the public site shows. Review the changes below before confirming.
              </p>

              <div className="mt-4 border-t border-border pt-4">
                <DiffView diff={diff} rationaleDiffs={rationaleDiffs} />
              </div>

              {state.status === "error" && (
                <p className="mt-4 rounded-md bg-page p-3 text-sm text-ink" role="alert">
                  {state.message}
                </p>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={state.status === "publishing"}
                  className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink hover:bg-page disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-autofocus
                  onClick={confirmPublish}
                  disabled={state.status === "publishing"}
                  className="rounded-md bg-focus px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                >
                  {state.status === "publishing" ? "Publishing…" : "Confirm publish"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
