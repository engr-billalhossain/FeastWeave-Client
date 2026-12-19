"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";
import { viewerSchema } from "./auth";

export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [jwtClient()],
  fetchOptions: { credentials: "include", cache: "no-store" },
});

export function useViewer() {
  const session = authClient.useSession();
  const result = viewerSchema.nullable().safeParse(session.data);
  return {
    viewer: result.success && !session.error ? result.data : null,
    pending: session.isPending,
    refetching: session.isRefetching,
    error: session.error ?? (!result.success ? { code: "INVALID_SESSION", status: 500 } : null),
    refetch: session.refetch,
  };
}
