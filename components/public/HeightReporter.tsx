"use client";

import { useEffect } from "react";

// Lets a host page auto-size the iframe instead of guessing a fixed height
// or nesting a scrollbar-in-a-scrollbar. Only does anything when actually
// framed (window.self !== window.top) — harmless no-op otherwise, so this
// can mount unconditionally rather than needing its own ?embed=1 check.
//
// postMessage targetOrigin is "*": the embedding host isn't confirmed yet
// (CONTEXT.md §2), and the payload is just a height in pixels — nothing
// sensitive to leak by broadcasting it to whichever parent is listening.
export function HeightReporter() {
  useEffect(() => {
    if (typeof window === "undefined" || window.self === window.top) return;

    function reportHeight() {
      window.parent.postMessage(
        { source: "country-index-dashboard", type: "resize", height: document.documentElement.scrollHeight },
        "*"
      );
    }

    reportHeight();
    const observer = new ResizeObserver(reportHeight);
    observer.observe(document.documentElement);
    window.addEventListener("load", reportHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener("load", reportHeight);
    };
  }, []);

  return null;
}
