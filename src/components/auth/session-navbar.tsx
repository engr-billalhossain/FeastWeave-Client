"use client";

import { PublicNavbar } from "@/components/public/navbar";
import { authClient, useViewer } from "@/lib/auth-client";
import { navigationSession } from "@/lib/navigation-session";

export function SessionNavbar() {
  const { viewer, pending } = useViewer();
  const session = navigationSession({ data: viewer, isPending: pending }, viewer?.role, () =>
    authClient.signOut(),
  );
  return <PublicNavbar session={session} />;
}
