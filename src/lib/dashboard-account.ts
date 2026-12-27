"use client";

import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiUrl } from "./api-url.mjs";
import { viewerSchema } from "./auth";
import { authClient } from "./auth-client";
import type { Role } from "./navigation-session";

const accountSchema = viewerSchema.pick({ user: true, role: true }).extend({
  active: z.literal(true),
  profileId: z.string().min(1),
});
const responseSchema = z.object({ data: accountSchema });
export type DashboardAccount = z.infer<typeof accountSchema>;

export type DashboardRequest = {
  signal?: AbortSignal;
  method?: "POST" | "PUT" | "PATCH" | "DELETE";
  body?: object | FormData;
  version?: number;
  idempotencyKey?: string;
};

// Keep the token local to this request. A 401 from the API can mean the token
// expired or its authorization version changed. Renew once through the cookie.
export async function dashboardRequest(path: string, options: DashboardRequest = {}) {
  const { signal, method, body, version, idempotencyKey } = options;
  const limit = AbortSignal.timeout(
    body instanceof FormData ? 60_000 : path.endsWith("/checkout") ? 25_000 : 10_000,
  );
  const timeout = signal ? AbortSignal.any([signal, limit]) : limit;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await authClient.token({
      fetchOptions: { signal: timeout, redirect: "error" },
    });
    if (error?.status === 401) return { status: "guest" } as const;
    if (error?.status === 403) return { status: "disabled" } as const;
    if (error || !data?.token) throw new Error("Could not obtain an access token.");

    const response = await fetch(apiUrl + path, {
      method,
      headers: {
        Authorization: "Bearer " + data.token,
        ...(body && !(body instanceof FormData) && { "Content-Type": "application/json" }),
        ...(version !== undefined && { "If-Match": '"' + version + '"' }),
        ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
      },
      body: body instanceof FormData ? body : JSON.stringify(body),
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: timeout,
    });
    if (response.status === 401) continue;
    if (response.status === 403 && path === "/me") return { status: "disabled" } as const;
    return { status: "response", response } as const;
  }
  // A live session with a failing API is not evidence that the user signed out.
  throw new Error("Could not verify dashboard access.");
}

export async function readDashboardAccount(signal: AbortSignal) {
  const result = await dashboardRequest("/me", { signal });
  if (result.status !== "response") return result;
  if (!result.response.ok) throw new Error("Could not verify dashboard access.");
  const { data: account } = responseSchema.parse(await result.response.json());
  return { status: "authenticated", account } as const;
}

// /me can finish before the dashboard bundle loads. Reuse it for this navigation
// without suppressing revalidation when Better Auth refreshes the session.
const navigationWindow = 5_000;

export function dashboardAccountQuery(userId: string, role: Role) {
  return queryOptions({
    queryKey: ["dashboard", userId, role],
    queryFn: ({ signal }) => readDashboardAccount(signal),
    retry: false,
    gcTime: navigationWindow,
    refetchOnMount: (query) => query.isStaleByTime(navigationWindow),
  });
}
