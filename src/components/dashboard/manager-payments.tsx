"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PaymentDetails, paymentDate } from "./payment-details";
import { useQuery } from "@tanstack/react-query";
import { CircleDollarSign, CreditCard, Search } from "lucide-react";

import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { formatMinor } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getManagerPaymentSummary,
  listManagerBookings,
  listManagerPayments,
  ManagerBookingsError,
  type ManagerPayment,
} from "@/lib/manager-bookings";

const pageSize = 10;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date(value + "T12:00:00+06:00"));
}

function statusStyle(status: string) {
  if (status === "Paid") return "bg-emerald-50 text-emerald-800";
  if (status === "Failed") return "bg-rose-50 text-rose-800";
  if (status === "Refunded") return "bg-slate-100 text-slate-700";
  return "bg-amber-50 text-amber-800";
}

function customerName(payment: ManagerPayment) {
  return payment.customerName ?? "Customer";
}

export function ManagerPayments() {
  const { user } = useDashboardAccount();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const summary = useQuery({
    queryKey: ["manager-payment-summary", user.id],
    queryFn: ({ signal }) => getManagerPaymentSummary(signal),
    retry: false,
  });
  const payments = useQuery({
    queryKey: ["manager-payments", user.id, term, page],
    queryFn: ({ signal }) => listManagerPayments({ page, pageSize, search: term, signal }),
    retry: false,
  });
  const [balancePage, setBalancePage] = useState(1);
  const awaiting = useQuery({
    queryKey: ["manager-awaiting-payment", user.id, balancePage],
    queryFn: ({ signal }) =>
      listManagerBookings({
        view: "events",
        page: balancePage,
        pageSize: 10,
        awaitingPayment: true,
        signal,
      }),
    retry: false,
  });
  const error = summary.error ?? payments.error ?? awaiting.error;
  const errorMessage =
    error instanceof ManagerBookingsError
      ? error.message
      : "We couldn’t load your payment history. Check your connection and try again.";
  const retry = () => {
    void summary.refetch();
    void payments.refetch();
    void awaiting.refetch();
  };
  const rows = payments.data?.data ?? [];
  const totalPages = payments.data?.meta.totalPages ?? 0;

  return (
    <div>
      <header className="mb-7">
        <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
          Manager workspace
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-[2.4rem]">
          Payment history
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Review verified receipts, refunds, and completed events with balances due.
        </p>
      </header>

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Gross received",
            value: summary.data ? formatMinor(summary.data.grossReceivedMinor) : "—",
            note: summary.data
              ? formatMinor(summary.data.refundedMinor) + " refunded"
              : "Verified settlements",
            icon: CircleDollarSign,
          },
          {
            label: "Successful payments",
            value: summary.data?.successfulCount ?? "—",
            note: "Verified transaction count",
            icon: CreditCard,
          },
          {
            label: "Outstanding balance",
            value: summary.data ? formatMinor(summary.data.outstandingMinor) : "—",
            note: `${summary.data?.outstandingCount ?? "—"} completed ${summary.data?.outstandingCount === 1 ? "booking" : "bookings"}`,
            icon: CreditCard,
          },
        ].map((metric) => (
          <section
            key={metric.label}
            className="rounded-2xl border border-[#e7e9e4] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#65746b]">{metric.label}</p>
              <metric.icon aria-hidden="true" className="size-5 text-forest" />
            </div>
            <p className="mt-3 font-heading text-2xl font-semibold text-[#23372f]">
              {metric.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{metric.note}</p>
          </section>
        ))}
      </div>

      {(summary.isError || payments.isError || awaiting.isError) && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          {errorMessage}
          <Button variant="outline" className="ml-3" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {awaiting.isPending ? (
        <section
          role="status"
          aria-label="Loading outstanding balances"
          className="mb-5 space-y-3 rounded-2xl border border-[#e7e9e4] bg-white p-5"
        >
          <Skeleton className="h-6 w-60" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </section>
      ) : awaiting.data?.data.length ? (
        <section className="mb-5 overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white">
          <div className="border-b border-[#edf0eb] px-5 py-5 sm:px-6">
            <h2 className="font-heading text-base font-semibold text-[#23372f]">
              Completed bookings awaiting payment
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Customer balances use the immutable booking total.
            </p>
          </div>
          <ul className="divide-y px-5 sm:px-6">
            {awaiting.data.data.map((booking) => (
              <li
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div>
                  <p className="font-semibold text-[#34473c]">
                    {booking.customer?.name ?? booking.customerName ?? "Customer"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <Link
                      className="font-semibold underline"
                      href={"/dashboard/manager/bookings/" + booking.id}
                    >
                      {booking.reference} · {booking.snapshot.name} ·{" "}
                      {formatDate(booking.eventDate)}
                    </Link>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-[#34473c]">
                    {formatMinor(String(booking.snapshot.totalMinor))}
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    {booking.paymentStatus}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-[#edf0eb] px-5 py-3 text-xs text-muted-foreground">
            {awaiting.data.meta.totalPages > 1 && (
              <nav
                aria-label="Outstanding pages"
                className="mb-3 flex flex-wrap items-center gap-3"
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={balancePage === 1}
                  onClick={() => setBalancePage(balancePage - 1)}
                >
                  Previous
                </Button>
                Page {balancePage} of {awaiting.data.meta.totalPages}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={balancePage >= awaiting.data.meta.totalPages}
                  onClick={() => setBalancePage(balancePage + 1)}
                >
                  Next
                </Button>
              </nav>
            )}
            <Link
              href="/dashboard/manager/events"
              className="font-semibold text-forest hover:underline"
            >
              Open booking workspace
            </Link>
          </div>
        </section>
      ) : awaiting.isError ? null : (
        <div className="mb-5">
          <EmptyState
            icon={CreditCard}
            title="No completed balances due"
            description="Completed unpaid bookings assigned to your business will appear here."
          />
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
        <div className="flex flex-col gap-4 border-b border-[#edf0eb] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#23372f]">Transactions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {payments.data?.meta.total ?? "—"} payment attempts
            </p>
          </div>
          <label className="relative block w-full sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7b8780]"
            />
            <Input
              aria-label="Search payments"
              placeholder="Search transaction reference"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-10"
            />
          </label>
        </div>
        {payments.isPending ? (
          <div role="status" aria-label="Loading manager payments" className="space-y-3 p-5">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : rows.length ? (
          <>
            <Table label="Manager payment transactions" className="min-w-[48rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Customer / booking</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-semibold">
                      <PaymentDetails payment={payment} role="manager" />
                    </TableCell>
                    <TableCell>
                      <span className="block font-medium text-[#34473c]">
                        {customerName(payment)}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {payment.bookingReference ?? payment.bookingId}
                        {payment.packageName ? ` · ${payment.packageName}` : ""}
                      </span>
                    </TableCell>
                    <TableCell>{payment.method ?? "Online"}</TableCell>
                    <TableCell>{formatMinor(String(payment.amountMinor))}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(payment.status)}`}
                      >
                        {payment.status}
                      </span>
                    </TableCell>
                    <TableCell>{paymentDate(payment.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {totalPages > 1 && (
              <nav
                aria-label="Payment history pages"
                className="flex items-center justify-between border-t border-[#edf0eb] px-5 py-4"
              >
                <p className="text-xs text-muted-foreground">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </nav>
            )}
          </>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={CreditCard}
              title={term ? "No matching payments" : "No payment attempts yet"}
              description="Verified and unresolved attempts for your assigned bookings will appear here."
            />
          </div>
        )}
      </section>
    </div>
  );
}
