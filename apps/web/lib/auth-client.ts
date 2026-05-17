"use client";

import { createAuthClient } from "better-auth/react";
import { passkeyClient } from "@better-auth/passkey/client";
import { magicLinkClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  // Rewrites in next.config.ts proxy /api/auth/* to the API on the same origin
  baseURL: process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:8000",
  plugins: [passkeyClient(), magicLinkClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
