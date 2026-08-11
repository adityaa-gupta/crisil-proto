"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Appends ?embed=1 to every internal link's href after each navigation, so
// opening a link in a new tab (or any full-page navigation) from an
// embedded dashboard doesn't land on a page showing full chrome again.
//
// Keyed off the data-embed attribute (set before paint by the inline
// script in app/layout.tsx), NOT useSearchParams(): Next's client router
// navigates from a Link's React prop rather than its DOM href, so the
// query param is dropped from the URL after the first SPA navigation —
// but the attribute persists on <html> for the life of the iframe, which
// is exactly the scope embed mode should have. This also keeps the
// component free of useSearchParams, so it needs no Suspense boundary and
// can't affect static rendering (see SiteHeader's comment).
//
// Renders nothing; DOM side effects only.
export function EmbedLinkRewriter() {
  const pathname = usePathname();

  useEffect(() => {
    if (document.documentElement.getAttribute("data-embed") !== "1") return;
    const anchors = document.querySelectorAll<HTMLAnchorElement>("a");
    anchors.forEach((anchor) => {
      if (!anchor.href.startsWith(window.location.origin)) return;
      const url = new URL(anchor.href);
      if (url.searchParams.get("embed") !== "1") {
        url.searchParams.set("embed", "1");
        anchor.href = url.toString();
      }
    });
    // pathname dependency re-runs this after each client-side navigation
    // lands new links in the DOM.
  }, [pathname]);

  return null;
}
