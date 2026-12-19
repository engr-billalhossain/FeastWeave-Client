"use client";

import { createAuthClient } from "better-auth/react";
import { viewerSchema } from "./auth";

export const authClient = createAuthClient({
  basePath: "/api/auth",
  fetchOptions: { credentials: "include", cache: "no-store" },
});

export function useViewer() {
  const session = authClient.useSession();
  const result = viewerSchema.nullable().safeParse(session.data);
  return {
    viewer: result.success && !session.error ? result.data : null,
    pending: session.isPending,
    error: session.error ?? (!result.success ? { code: "INVALID_SESSION", status: 500 } : null),
    refetch: session.refetch,
  };
}
