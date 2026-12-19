import "server-only";
import { cookies } from "next/headers";
import { viewerSchema } from "./auth";

// Dashboard requests must be checked by Express. Forward only the session
// cookie and leave session rotation to browser requests that receive Set-Cookie.
export async function serverViewer() {
  const jar = await cookies();
  const session =
    jar.get("__Secure-feastweave.session_token") ?? jar.get("feastweave.session_token");
  if (!session) return { status: "guest" } as const;
  const origin =
    process.env.API_INTERNAL_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const url = new URL("/api/auth/get-session?disableRefresh=true", origin);
  try {
    const response = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(6000),
      headers: { cookie: session.name + "=" + encodeURIComponent(session.value) },
    });
    if (response.status === 401) return { status: "guest" } as const;
    if (response.status === 403) return { status: "disabled" } as const;
    if (!response.ok) return { status: "unavailable" } as const;
    const data = viewerSchema.nullable().parse(await response.json());
    if (!data) return { status: "guest" } as const;
    return { status: "authenticated", role: data.role, userId: data.user.id } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
}
