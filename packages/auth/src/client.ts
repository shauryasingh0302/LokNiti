"use client";

import { createAuthClient } from "better-auth/react";

const apiUrl = typeof window !== "undefined"
  ? window.location.origin
  : (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");

export const authClient = createAuthClient({
  baseURL: apiUrl,
  basePath: "/api/auth",
});

export type AuthClientType = typeof authClient;
