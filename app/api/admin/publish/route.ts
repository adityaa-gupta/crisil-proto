import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { publish } from "@/lib/snapshots";

export const dynamic = "force-dynamic";

// TECH_SPEC.md §3: route handlers check the session themselves — never rely
// on middleware alone for authorisation.
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const version = typeof body === "object" && body !== null ? Number((body as { version?: unknown }).version) : NaN;
  if (!Number.isInteger(version)) {
    return NextResponse.json({ error: "A valid version number is required." }, { status: 400 });
  }

  let published;
  try {
    // Atomic: the previously published snapshot archives and this one
    // publishes in a single transaction — TECH_SPEC.md §6.
    published = await publish(version, session.user.email);
  } catch (error) {
    console.error("Publish failed", error);
    return NextResponse.json(
      { error: "Publish failed — the live site still shows the previous version. Try again." },
      { status: 502 }
    );
  }

  // Only after the write commits — TECH_SPEC.md §6. This is the entire
  // "trigger render" mechanism: no build hook, no CDN purge.
  //
  // Next.js 16 changed revalidateTag's default (profile="max") to
  // stale-while-revalidate — the next visitor would still get the old page
  // while a fresh one rebuilds in the background. FLOW.md expects the site
  // to reflect a publish within seconds, so this needs the immediate-expiry
  // form the docs recommend for exactly this case (a route handler acting
  // like a webhook, not a Server Action — see revalidateTag's docs on
  // `{ expire: 0 }`).
  revalidateTag("index-data", { expire: 0 });

  return NextResponse.json({ published: true, version: published.version });
}
