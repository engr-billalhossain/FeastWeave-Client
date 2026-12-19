import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { DashboardGuard, DashboardProblem } from "@/components/auth/dashboard-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { authPath } from "@/lib/auth";
import { dashboardPaths } from "@/lib/navigation-session";
import { serverViewer } from "@/lib/server-viewer";

export default async function RoleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const destination = Object.values(dashboardPaths).find((path) => path === `/dashboard/${role}`);
  if (!destination) notFound();

  const viewer = await serverViewer();
  if (viewer.status === "guest") redirect(authPath("/login", destination));
  if (viewer.status !== "authenticated")
    return <DashboardProblem disabled={viewer.status === "disabled"} />;
  if (dashboardPaths[viewer.role] !== destination) redirect(dashboardPaths[viewer.role]);

  return (
    <DashboardGuard role={viewer.role} userId={viewer.userId}>
      <DashboardShell>{children}</DashboardShell>
    </DashboardGuard>
  );
}
