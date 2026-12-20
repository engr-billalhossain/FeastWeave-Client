import { notFound } from "next/navigation";
import { ManagerBookingRequests } from "@/components/dashboard/manager-bookings";
import { CustomerBookingDetail } from "@/components/dashboard/customer-dashboard";

export default async function CustomerBookingPage({
  params,
}: {
  params: Promise<{ role: string; id: string }>;
}) {
  const { role, id } = await params;
  if (!/^[\da-fA-F]{24}$/.test(id)) notFound();
  if (role === "manager") return <ManagerBookingRequests initialId={id} />;
  if (role !== "customer") notFound();
  return <CustomerBookingDetail bookingId={id} />;
}
