import { notFound, redirect } from "next/navigation";
import { dashboardPaths } from "@/lib/navigation-session";

// Until server-side session checks and dashboards are connected, every
// request is anonymous. Only allow known internal dashboard destinations.
export default async function DashboardEntry({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  const destination = Object.values(dashboardPaths).find((path) => path === `/dashboard/${role}`);
  if (!destination) notFound();
  redirect(`/login?returnTo=${encodeURIComponent(destination)}`);
}
