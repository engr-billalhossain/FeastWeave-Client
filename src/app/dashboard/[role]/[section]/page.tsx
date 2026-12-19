import { notFound } from "next/navigation";
import { DashboardSectionPage } from "@/components/dashboard/dashboard-section-page";
import { dashboardSection } from "@/lib/dashboard-navigation";
import { dashboardPaths } from "@/lib/navigation-session";

export default async function DashboardSection({
  params,
}: {
  params: Promise<{ role: string; section: string }>;
}) {
  const { role: roleSegment, section } = await params;
  const role = Object.entries(dashboardPaths).find(
    ([, path]) => path === `/dashboard/${roleSegment}`,
  )?.[0];
  if (role !== "Customer" && role !== "Manager" && role !== "Admin") notFound();

  const item = dashboardSection(role, section);
  if (!item) notFound();
  return <DashboardSectionPage role={role} item={item} />;
}
