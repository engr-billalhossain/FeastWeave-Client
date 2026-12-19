import { notFound } from "next/navigation";
import { PaymentResult } from "@/components/dashboard/payment-result";

export default async function PaymentOutcomePage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string; outcome: string }>;
  searchParams: Promise<{ transaction?: string | string[] }>;
}) {
  const [{ role, outcome }, query] = await Promise.all([params, searchParams]);
  if (role !== "customer" || !["success", "failure", "cancel"].includes(outcome)) notFound();
  const transactionId =
    typeof query.transaction === "string" && /^[\da-fA-F]{24}$/.test(query.transaction)
      ? query.transaction
      : undefined;
  return <PaymentResult transactionId={transactionId} />;
}
