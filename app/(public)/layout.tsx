import type { Metadata } from "next";
import { getPublishedSnapshot } from "@/lib/snapshots";
import { formatAsOf } from "@/lib/format";
import { Banner } from "@/components/public/Banner";
import { SiteHeader } from "@/components/public/SiteHeader";
import { HeightReporter } from "@/components/public/HeightReporter";
import { EmbedLinkRewriter } from "@/components/public/EmbedLinkRewriter";

// TECH_SPEC.md §9: while data is placeholder, noindex the whole site.
const showSampleBanner = process.env.SHOW_SAMPLE_DATA_BANNER === "true";

export const metadata: Metadata = showSampleBanner ? { robots: { index: false, follow: false } } : {};

export default async function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const snapshot = await getPublishedSnapshot();
  const payload = snapshot?.payload;
  const countries = payload
    ? [...payload.countries].sort((a, b) => a.display_order - b.display_order)
    : [];

  return (
    <>
      <HeightReporter />
      <EmbedLinkRewriter />
      {showSampleBanner && <Banner />}
      <SiteHeader
        indexName={payload?.meta.index_name ?? "Country Index Dashboard"}
        asOf={payload ? formatAsOf(payload.meta.as_of) : null}
        countries={countries}
      />
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm leading-relaxed text-ink-muted">
          {payload?.meta.disclaimer ?? "This index has not been published yet."}
        </div>
      </footer>
    </>
  );
}
