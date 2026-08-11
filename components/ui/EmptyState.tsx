// FLOW.md §5: "No snapshot published yet → Public pages show a neutral
// 'This index has not been published yet' state. Never a stack trace, never
// an empty matrix."
export function EmptyState({ message }: { message?: string }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="text-lg text-ink-secondary">{message ?? "This index has not been published yet."}</p>
    </div>
  );
}
