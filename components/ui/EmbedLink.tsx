"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";

// Preserves ?embed=1 across internal navigation — without this, clicking a
// country link inside an embedded iframe would land on a page showing full
// chrome again, which looks broken to whoever's hosting the embed.
export function EmbedLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const searchParams = useSearchParams();
  const isEmbedded = searchParams.get("embed") === "1";
  const finalHref = isEmbedded ? `${href}${href.includes("?") ? "&" : "?"}embed=1` : href;
  return <Link href={finalHref} {...props} />;
}
