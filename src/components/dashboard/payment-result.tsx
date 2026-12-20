"use client";

import Link from "next/link";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, Clock3, CreditCard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/catalogue";
import {
  getCustomerPaymentByTransactionId,
  CustomerDashboardError,
} from "@/lib/customer-dashboard";

const paymentsPath = "/dashboard/customer/payments";

export function PaymentResult({ transactionId }: { transactionId?: string }) {
  const account = useDashboardAccount();
  const payment = useQuery({
    queryKey: ["customer-payment-result", account.user.id, transactionId],
    queryFn: ({ signal }) =>
      transactionId ? getCustomerPaymentByTransactionId(transactionId, signal) : null,
    enabled: Boolean(transactionId),
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "Pending" ? 3000 : false),
  });

  if (payment.isPending && transactionId) {
    return (
      <div role="status" aria-label="Checking payment" className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  const data = payment.data;
  const verified = data?.status === "Paid";
  const failed = data?.status === "Failed";
  const cancelled = failed && data?.reason === "cancelled";
  const refunded = data?.status === "Refunded";
  const pending = data?.status === "Pending";
  const title = verified
    ? "Payment verified"
    : cancelled
      ? "Payment cancelled"
      : failed
        ? "Payment not completed"
        : refunded
          ? "Payment refunded"
          : pending
            ? "Payment verification in progress"
            : "Payment status unavailable";
  const description = verified
    ? "SSLCOMMERZ confirmed this payment. Your booking balance is settled."
    : cancelled
      ? "SSLCOMMERZ confirmed that this payment attempt was cancelled. No payment was recorded."
      : failed
        ? "The payment provider confirmed that this attempt did not complete. You can retry from the booking details."
        : refunded
          ? "This payment has been refunded. The original transaction remains in your history."
          : pending
            ? "We are checking the provider status. Keep this page open or check payment history; do not start another attempt yet."
            : "We could not verify a payment for this reference in your account. Check your payment history or try again.";
  const Icon = verified ? CheckCircle2 : pending ? Clock3 : failed ? CircleAlert : CreditCard;

  return (
    <main className="mx-auto max-w-2xl">
      <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
        Customer workspace
      </p>
      <section
        aria-live="polite"
        className="mt-4 rounded-2xl border border-[#e7e9e4] bg-white p-6 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:p-8"
      >
        <div
          className={`grid size-12 place-items-center rounded-full ${verified ? "bg-emerald-50 text-emerald-700" : failed ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800"}`}
        >
          <Icon aria-hidden="true" className="size-6" />
        </div>
        <h1 className="mt-5 font-heading text-2xl font-semibold text-[#23372f]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {payment.isError && (
          <p role="alert" className="mt-4 text-sm text-rose-800">
            {payment.error instanceof CustomerDashboardError
              ? payment.error.message
              : "We couldn’t load your payment status. Please retry."}
          </p>
        )}
        {data && (
          <dl className="mt-6 grid gap-4 rounded-xl bg-[#f7f8f6] p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">Amount</dt>
              <dd className="mt-1 text-sm font-semibold text-[#34473c]">
                {formatPrice(data.amountMinor)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">Transaction reference</dt>
              <dd className="mt-1 text-sm font-semibold break-all text-[#34473c]">
                {data.reference ?? data.merchantTransactionId ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">Verified status</dt>
              <dd className="mt-1 text-sm font-semibold text-[#34473c]">{data.status}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">Booking</dt>
              <dd className="mt-1 text-sm font-semibold text-[#34473c]">
                <Link
                  href={`/dashboard/customer/bookings/${encodeURIComponent(data.bookingId)}`}
                  className="text-forest hover:underline"
                >
                  View booking
                </Link>
              </dd>
            </div>
          </dl>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {payment.isError && (
            <Button variant="outline" onClick={() => void payment.refetch()}>
              Check again
            </Button>
          )}
          <Button asChild>
            <Link href={paymentsPath}>Payment history</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/customer/bookings">My bookings</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
