import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const heading = Fraunces({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Country Index Dashboard",
};

// Sets data-embed="1" on <html> synchronously, before paint, purely from
// the raw query string — no React hook involved, so it has no bearing on
// static rendering (see components/public/SiteHeader.tsx's comment for
// why that distinction matters here). Runs in <head>, before any body
// content parses, which is what makes [data-embed="1"] #site-header
// { display: none } (globals.css) hide the header with zero flash.
const EMBED_DETECT_SCRIPT = `
(function () {
  try {
    if (new URLSearchParams(location.search).get("embed") === "1") {
      document.documentElement.setAttribute("data-embed", "1");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <head>
        {/* eslint-disable-next-line react/no-danger */}
        <script dangerouslySetInnerHTML={{ __html: EMBED_DETECT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
