import { notFound } from "next/navigation";
import { CustomerBookingDetail } from "@/components/dashboard/customer-dashboard";

export default async function CustomerBookingPage({
  params,
}: {
  params: Promise<{ role: string; id: string }>;
}) {
  const { role, id } = await params;
  if (role !== "customer" || !/^[\da-fA-F]{24}$/.test(id)) notFound();
  return <CustomerBookingDetail bookingId={id} />;
}
