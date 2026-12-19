import { notFound } from "next/navigation";
import { DashboardSectionPage } from "@/components/dashboard/dashboard-section-page";
import {
  CustomerBookings,
  CustomerPackages,
  CustomerPayments,
  CustomerProfile,
} from "@/components/dashboard/customer-dashboard";
import { ManagerPackages } from "@/components/dashboard/manager-packages";
import { ManagerPayments } from "@/components/dashboard/manager-payments";
import {
  ManagerBookingRequests,
  ManagerConfirmedEvents,
} from "@/components/dashboard/manager-bookings";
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
  if (role === "Customer") {
    switch (section) {
      case "bookings":
        return <CustomerBookings />;
      case "packages":
        return <CustomerPackages />;
      case "payments":
        return <CustomerPayments />;
      case "profile":
        return <CustomerProfile />;
    }
  }
  if (role === "Manager" && section === "bookings") return <ManagerBookingRequests />;
  if (role === "Manager" && section === "calendar") return <ManagerConfirmedEvents />;
  if (role === "Manager" && section === "packages") return <ManagerPackages />;
  if (role === "Manager" && section === "payments") return <ManagerPayments />;
  return <DashboardSectionPage role={role} item={item} />;
}
