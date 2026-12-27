"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";
import { viewerSchema } from "./auth";

export const authClient = createAuthClient({
  basePath: "/api/auth",
  plugins: [jwtClient()],
  fetchOptions: {
    credentials: "include",
    cache: "no-store",
    onRequest(request) {
      if (!/\/get-session(?:\?|$)/.test(String(request.url))) return;
      // Better Auth passes its own signal, so preserve cancellation on session changes.
      const limit = AbortSignal.timeout(8_000);
      request.signal = request.signal ? AbortSignal.any([request.signal, limit]) : limit;
    },
  },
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
