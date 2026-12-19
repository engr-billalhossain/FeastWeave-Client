"use client";

import { z } from "zod";
import { viewerSchema } from "./auth";
import { authClient } from "./auth-client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";
const accountSchema = viewerSchema.pick({ user: true, role: true }).extend({
  active: z.literal(true),
});
const responseSchema = z.object({ data: accountSchema });
export type DashboardAccount = z.infer<typeof accountSchema>;

// Keep the token local to this read. A 401 from the API can mean the token
// expired or its authorization version changed. Renew once through the cookie.
export async function readDashboardAccount(signal: AbortSignal) {
  const timeout = AbortSignal.any([signal, AbortSignal.timeout(10000)]);
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await authClient.token({
      fetchOptions: { signal: timeout, redirect: "error" },
    });
    if (error?.status === 401) return { status: "guest" } as const;
    if (error?.status === 403) return { status: "disabled" } as const;
    if (error || !data?.token) throw new Error("Could not obtain an access token.");

    const response = await fetch(apiUrl.replace(/\/+$/, "") + "/me", {
      headers: { Authorization: "Bearer " + data.token },
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: timeout,
    });
    if (response.status === 401) continue;
    if (response.status === 403) return { status: "disabled" } as const;
    if (!response.ok) break;
    const { data: account } = responseSchema.parse(await response.json());
    return { status: "authenticated", account } as const;
  }
  // A live session with a failing API is not evidence that the user signed out.
  throw new Error("Could not verify dashboard access.");
}
