import { DashboardWelcome } from "@/components/auth/dashboard-welcome";
import { CustomerOverview } from "@/components/dashboard/customer-dashboard";

export default async function DashboardEntry({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  return role === "customer" ? <CustomerOverview /> : <DashboardWelcome />;
}
