import { NextResponse, type NextRequest } from "next/server";
import { authPath, safeReturnPath } from "@/lib/auth";

// This shortcut only preserves the guest's destination. The layout and API
// always verify the session and role, including when a cookie exists.
export function proxy(request: NextRequest) {
  if (
    request.cookies.has("feastweave.session_token") ||
    request.cookies.has("__Secure-feastweave.session_token")
  )
    return NextResponse.next();
  const url = request.nextUrl.clone();
  url.searchParams.delete("_rsc");
  const target = safeReturnPath(url.pathname + url.search);
  if (!target) return NextResponse.next();
  return NextResponse.redirect(new URL(authPath("/login", target), url.origin));
}
export const config = { matcher: "/dashboard/:path*" };
