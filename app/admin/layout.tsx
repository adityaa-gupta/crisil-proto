import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";

// Admin is never indexed, regardless of the public sample-data banner flag.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// middleware.ts already redirects unauthenticated requests before this
// renders, but TECH_SPEC.md §3 is explicit: never rely on middleware alone
// for authorisation. This check is the layout's own, independent of it.
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  return (
    <div>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <p className="font-display text-lg font-semibold text-ink">Admin</p>
            <p className="text-sm text-ink-muted">Signed in as {session.user?.email}</p>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink hover:bg-page"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
