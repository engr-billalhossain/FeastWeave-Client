import { redirect } from "next/navigation";
import { DashboardProblem } from "@/components/auth/dashboard-guard";
import { dashboardPaths } from "@/lib/navigation-session";
import { serverViewer } from "@/lib/server-viewer";

export default async function DashboardIndex() {
  const viewer = await serverViewer();
  if (viewer.status === "guest") redirect("/login");
  if (viewer.status === "authenticated") redirect(dashboardPaths[viewer.role]);
  return <DashboardProblem disabled={viewer.status === "disabled"} />;
}
