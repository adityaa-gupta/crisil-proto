import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./lib/auth.config";

// A second, provider-free NextAuth instance built from the shared config —
// this is what keeps bcryptjs and the Credentials provider out of the
// middleware bundle. TECH_SPEC.md §3: middleware handles the redirect;
// route handlers still check the session themselves independently.
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  if (!req.auth) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }
});

export const config = {
  matcher: ["/admin/:path*"],
};
