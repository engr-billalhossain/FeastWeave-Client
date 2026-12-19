import { authPath } from "./auth";
import { isValidPackageId } from "./catalogue";
import type { Role } from "./navigation-session";

// The customer workspace owns P08. The detail page only decides whether a
// package may enter it, and keeps that package through any sign-in detour.
export function bookingPath(packageId: string) {
  return isValidPackageId(packageId) ? "/book/" + packageId : null;
}

export function bookingHref(packageId: string, role?: Role | null) {
  const path = bookingPath(packageId);
  if (!path) return null;
  if (role && role !== "Customer") return null;
  return role ? path : authPath("/login", path);
}
