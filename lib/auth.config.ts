import type { NextAuthConfig } from "next-auth";

// Shared between middleware.ts and lib/auth.ts. Deliberately has no
// providers — middleware only ever needs to check whether a session/JWT
// exists, never re-run the Credentials authorize() step, so keeping this
// config provider-free means middleware never pulls in bcryptjs at all.
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8-hour expiry — TECH_SPEC.md §4
  },
  providers: [],
  callbacks: {
    authorized({ auth }) {
      return Boolean(auth?.user);
    },
  },
} satisfies NextAuthConfig;
