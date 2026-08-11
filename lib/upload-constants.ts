// No server-only imports here (unlike lib/storage.ts, lib/validate.ts) —
// this file is safe to import from a client component too.
export const MAX_UPLOAD_SIZE_BYTES = 4 * 1024 * 1024; // TECH_SPEC.md §5
