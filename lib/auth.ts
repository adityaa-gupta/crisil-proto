import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email.trim().toLowerCase() : null;
        const password = typeof credentials?.password === "string" ? credentials.password : null;
        if (!email || !password) return null;

        const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
        const adminHash = process.env.ADMIN_PASSWORD_HASH;
        if (!adminEmail || !adminHash || email !== adminEmail) return null;

        const valid = await bcrypt.compare(password, adminHash);
        if (!valid) return null;

        return { id: email, email };
      },
    }),
    // TODO(decision): the production path is Microsoft Entra ID SSO
    // (CONTEXT.md §5) — Crisil is a Microsoft environment, so SSO removes
    // the need for anyone to store or rotate a password, and access follows
    // the existing joiner/leaver process. Swapping in this block is the
    // entire migration: the session shape (an identifying email string
    // written to created_by/published_by) stays the same either way, so
    // nothing else in the app changes.
    //
    // import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
    // MicrosoftEntraID({
    //   clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
    //   clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
    //   issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
    // }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    jwt({ token, user }) {
      if (user?.email) token.email = user.email;
      return token;
    },
    session({ session, token }) {
      if (token.email) session.user.email = token.email as string;
      return session;
    },
  },
});
