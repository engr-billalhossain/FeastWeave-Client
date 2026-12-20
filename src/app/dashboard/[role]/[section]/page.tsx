import { notFound, redirect } from "next/navigation";
import { AnalyticsDashboard } from "@/components/dashboard/analytics-dashboard";
import { DashboardSectionPage } from "@/components/dashboard/dashboard-section-page";
import {
  CustomerBookings,
  CustomerPackages,
  CustomerPayments,
  CustomerProfile,
} from "@/components/dashboard/customer-dashboard";
import { ManagerPackages } from "@/components/dashboard/manager-packages";
import { ManagerProfile } from "@/components/dashboard/manager-profile";
import { ManagerPayments } from "@/components/dashboard/manager-payments";
import {
  AdminBookings,
  AdminCustomers,
  AdminManagers,
  AdminPackages,
  AdminTransactions,
} from "@/components/dashboard/admin-dashboard";
import {
  ManagerBookingRequests,
  ManagerConfirmedEvents,
} from "@/components/dashboard/manager-bookings";
import { dashboardSection } from "@/lib/dashboard-navigation";
import { dashboardPaths } from "@/lib/navigation-session";

export default async function DashboardSection({
  params,
  searchParams,
}: {
  params: Promise<{ role: string; section: string }>;
  searchParams?: Promise<{ managerId?: string; awaiting?: string }>;
}) {
  const { role: roleSegment, section } = await params;
  const role = Object.entries(dashboardPaths).find(
    ([, path]) => path === `/dashboard/${roleSegment}`,
  )?.[0];
  if (role !== "Customer" && role !== "Manager" && role !== "Admin") notFound();

  if (role === "Customer" && section === "wishlist") redirect("/dashboard/customer/favorites");
  const item = dashboardSection(role, section);
  if (!item) notFound();
  if (role === "Admin" && section === "analytics") return <AnalyticsDashboard detailed />;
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
  if (role === "Manager" && section === "calendar") return <ManagerConfirmedEvents calendar />;
  if (role === "Manager" && section === "events") return <ManagerConfirmedEvents />;
  if (role === "Manager" && section === "packages") return <ManagerPackages />;
  if (role === "Manager" && section === "payments") return <ManagerPayments />;
  if (role === "Manager" && section === "profile") return <ManagerProfile />;
  if (role === "Admin") {
    const filters = await searchParams;
    const managerId =
      typeof filters?.managerId === "string" && /^[a-f0-9]{24}$/.test(filters.managerId)
        ? filters.managerId
        : "";
    switch (section) {
      case "managers":
        return <AdminManagers />;
      case "customers":
        return <AdminCustomers />;
      case "packages":
        return <AdminPackages initialManager={managerId} key={managerId} />;
      case "bookings":
        return (
          <AdminBookings
            initialManager={managerId}
            outstanding={filters?.awaiting === "true"}
            key={managerId + filters?.awaiting}
          />
        );
      case "transactions":
        return <AdminTransactions />;
    }
  }
  return <DashboardSectionPage role={role} section={section} />;
}
