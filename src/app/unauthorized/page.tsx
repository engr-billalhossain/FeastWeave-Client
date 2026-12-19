import type { Metadata } from "next";
import { unauthorized } from "next/navigation";

export const metadata: Metadata = {
  title: "Access restricted | FeastWeave",
  robots: { index: false, follow: false },
};

// A direct visit to /unauthorized uses the same interrupt as a server-side
// access check, so the status, noindex tag and UI stay consistent.
export default function UnauthorizedPage() {
  unauthorized();
}
