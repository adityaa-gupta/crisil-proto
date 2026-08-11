"use client";

import { useRef, useState } from "react";
import { ValidationReport } from "./ValidationReport";
import { DiffView, type Diff, type RationaleDiff } from "./DiffView";

type Issue = { code: string; message: string; tab?: string; row?: number; column?: string };

type UploadResponse =
  | { passed: true; version: number; warnings: Issue[]; diff: Diff | "first_publish"; rationaleDiffs: RationaleDiff[] }
  | { passed: false; errors: Issue[]; warnings: Issue[] }
  | { error: string };

export function UploadForm() {
  const [state, setState] = useState<
    | { status: "idle" }
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "rejected"; errors: Issue[] }
    | {
        status: "accepted";
        version: number;
        warnings: Issue[];
        diff: Diff | "first_publish";
        rationaleDiffs: RationaleDiff[];
      }
  >({ status: "idle" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setState({ status: "error", message: "Choose a file to upload." });
      return;
    }

    setState({ status: "loading" });
    const formData = new FormData();
    formData.append("file", file);

    let response: Response;
    try {
      response = await fetch("/api/admin/upload", { method: "POST", body: formData });
    } catch {
      setState({ status: "error", message: "Could not reach the server. Check your connection and try again." });
      return;
    }

    let body: UploadResponse;
    try {
      body = await response.json();
    } catch {
      setState({ status: "error", message: "The server returned an unexpected response." });
      return;
    }

    if ("error" in body) {
      setState({ status: "error", message: body.error });
      return;
    }
    if (!body.passed) {
      setState({ status: "rejected", errors: body.errors });
      return;
    }
    setState({
      status: "accepted",
      version: body.version,
      warnings: body.warnings,
      diff: body.diff,
      rationaleDiffs: body.rationaleDiffs,
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          name="file"
          accept=".xlsx"
          required
          className="text-sm text-ink-secondary file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink"
        />
        <button
          type="submit"
          disabled={state.status === "loading"}
          className="rounded-md bg-focus px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {state.status === "loading" ? "Uploading…" : "Upload"}
        </button>
      </form>

      {state.status === "error" && (
        <p className="rounded-md border border-border bg-surface p-3 text-sm text-ink" role="alert">
          {state.message}
        </p>
      )}

      {state.status === "rejected" && (
        <div role="alert">
          <ValidationReport errors={state.errors} warnings={[]} />
        </div>
      )}

      {state.status === "accepted" && (
        <div className="space-y-6 rounded-lg border border-border bg-surface p-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Saved as draft — version {state.version}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Nothing is live yet.{" "}
              <a
                href={`/admin/preview/${state.version}`}
                className="font-medium text-focus underline underline-offset-2"
              >
                Preview it
              </a>{" "}
              before publishing.
            </p>
          </div>
          {state.warnings.length > 0 && <ValidationReport errors={[]} warnings={state.warnings} />}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">What changed</h3>
            <div className="mt-2">
              <DiffView diff={state.diff} rationaleDiffs={state.rationaleDiffs} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
