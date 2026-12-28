"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Package,
  ReceiptText,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { DashboardWelcome } from "@/components/auth/dashboard-welcome";
import { PackageGrid, PackageSkeletons } from "@/components/catalogue/package-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  allTime,
  AnalyticsError,
  getOverview,
  periodSchema,
  reportDate,
  type Overview,
  type Period,
} from "@/lib/analytics";
import { packageQuery } from "@/lib/catalogue";
import { dashboardPaths } from "@/lib/navigation-session";
import { Counter, MetricCard } from "./metric-card";

const Charts = dynamic(() => import("./analytics-charts"), {
  loading: () => (
    <Skeleton className="h-80 rounded-2xl" role="status" aria-label="Loading charts" />
  ),
});

const scopeLabels = {
  Customer: "Your activity",
  Manager: "Your business",
  Admin: "All businesses",
};

function periodLabel({ dateFrom, dateTo }: Period) {
  if (!dateFrom && !dateTo) return "All time";
  if (!dateFrom) return "Through " + reportDate(dateTo);
  if (!dateTo) return "From " + reportDate(dateFrom);
  return reportDate(dateFrom) + " – " + reportDate(dateTo);
}

function DateFilter({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  const [open, setOpen] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Period>({
    resolver: zodResolver(periodSchema),
    defaultValues: period,
  });
  function apply(range: Period) {
    reset(range);
    setOpen(false);
    onChange(range);
  }
  function preset(month: boolean) {
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Dhaka" }).format(new Date());
    apply({
      dateFrom: month ? today.slice(0, 7) + "-01" : today.slice(0, 4) + "-01-01",
      dateTo: today,
    });
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
          aria-live="polite"
        >
          <CalendarDays aria-hidden="true" className="size-4" />
          <strong className="text-primary">{periodLabel(period)}</strong>
          <span>Asia/Dhaka</span>
        </p>
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Reporting period"
        >
          <Button size="sm" variant="ghost" onClick={() => preset(true)}>
            This month
          </Button>
          <Button size="sm" variant="ghost" onClick={() => preset(false)}>
            This year
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-expanded={open}
            onClick={() => {
              reset(period);
              setOpen(!open);
            }}
          >
            <CalendarRange aria-hidden="true" /> Date range
          </Button>
          {(period.dateFrom || period.dateTo) && (
            <Button variant="link" size="sm" onClick={() => apply(allTime)}>
              All time
            </Button>
          )}
        </div>
      </div>
      {open && (
        <form
          noValidate
          aria-label="Custom dates"
          onSubmit={handleSubmit(apply)}
          className="grid items-start gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-2 md:grid-cols-[1fr_1fr_auto]"
        >
          <Field label="Start date" error={errors.dateFrom?.message}>
            <Input type="date" {...register("dateFrom")} />
          </Field>
          <Field label="End date" error={errors.dateTo?.message}>
            <Input type="date" {...register("dateTo")} />
          </Field>
          <div className="flex gap-2 md:pt-7">
            <Button type="submit">Apply dates</Button>
            <Button variant="ghost" onClick={() => apply(allTime)}>
              Reset
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function Summary({ report }: { report: Overview }) {
  const { statusCounts, scope, outstandingCount, successfulCount } = report;
  return (
    <section aria-label={scopeLabels[scope]} className="space-y-4">
      <div className="grid gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          featured
          label={scope === "Customer" ? "Total paid" : "Verified revenue"}
          value={report.grossReceivedMinor}
          icon={Wallet}
          note={
            <>
              <Counter value={successfulCount} /> successful{" "}
              {successfulCount === 1 ? "transaction" : "transactions"}
            </>
          }
        />
        <MetricCard
          label="Total bookings"
          value={report.bookingCount}
          icon={ClipboardList}
          note={
            <>
              <Counter value={statusCounts.Pending} /> pending{" "}
              {statusCounts.Pending === 1 ? "request" : "requests"}
            </>
          }
        />
        <MetricCard
          label="Completed events"
          value={statusCounts.Completed}
          icon={CheckCircle2}
          note={
            <>
              <Counter value={statusCounts.Confirmed} /> confirmed{" "}
              {statusCounts.Confirmed === 1 ? "booking" : "bookings"}
            </>
          }
        />
        <MetricCard
          label="Awaiting payment"
          value={report.outstandingMinor}
          icon={ReceiptText}
          note={
            <>
              <Counter value={outstandingCount} /> unpaid{" "}
              {outstandingCount === 1 ? "booking" : "bookings"}
            </>
          }
        />
      </div>
      {report.scope !== "Customer" ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span className="font-semibold text-primary">
            {scope === "Admin" ? "Platform today" : "Your business today"}
          </span>
          {report.scope === "Admin" && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" aria-hidden="true" />
                <Counter value={report.customerCount} /> customers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Store className="size-4" aria-hidden="true" />
                <Counter value={report.managerCount} /> managers
              </span>
            </>
          )}
          <Link
            className="inline-flex items-center gap-1.5 hover:underline"
            href={dashboardPaths[scope] + "/packages"}
          >
            <Package className="size-4" aria-hidden="true" />
            <Counter value={report.packageCount} /> unarchived packages
          </Link>
        </div>
      ) : (
        report.nextEvent && (
          <Link
            className="flex flex-wrap items-center gap-2 text-sm text-primary hover:underline"
            href={dashboardPaths.Customer + "/bookings/" + report.nextEvent.id}
          >
            <CalendarDays aria-hidden="true" className="size-4" /> Next event
            <strong className="wrap-anywhere">{report.nextEvent.packageName}</strong>
            {reportDate(report.nextEvent.eventDate)}{" "}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        )
      )}
    </section>
  );
}

function FirstBooking() {
  // Reuse the first page of Explore packages without mixing offers into personal totals.
  const packages = useQuery(packageQuery({ page: 1, pageSize: 12 }));
  const offers = packages.data?.data.slice(0, 3) ?? [];
  const total = packages.data?.meta.total ?? 0;
  return (
    <section aria-label="Plan your first event" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-primary">Plan your first event</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            <span>No activity in this period</span>. Your bookings and payments will appear here.
          </p>
        </div>
        <Button asChild variant="link">
          <Link href={dashboardPaths.Customer + "/packages"}>
            {total > 1 ? "View all " + total + " packages" : "Explore packages"}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      {packages.isPending ? (
        <PackageSkeletons />
      ) : offers.length > 0 ? (
        <PackageGrid offers={offers} />
      ) : null}
    </section>
  );
}

function RecentBookings({ report }: { report: Overview }) {
  const href = dashboardPaths[report.scope] + "/bookings";
  return (
    <Card className="gap-2 px-5 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-primary">Recent bookings</h2>
        <Button asChild variant="link" size="sm">
          <Link href={href}>
            View bookings <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <ul className="divide-y">
        {report.recent.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
          >
            <div className="min-w-0">
              {report.scope !== "Admin" ? (
                <Link
                  href={href + "/" + row.id}
                  className="font-semibold wrap-anywhere text-primary hover:underline"
                >
                  {row.packageName}
                </Link>
              ) : (
                <p className="font-semibold wrap-anywhere">{row.packageName}</p>
              )}
              <p className="mt-1 text-xs wrap-anywhere text-muted-foreground">
                {row.reference} · Event on {reportDate(row.eventDate)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  row.bookingStatus === "Completed"
                    ? "success"
                    : row.bookingStatus === "Pending" || row.bookingStatus === "Awaiting Payment"
                      ? "waiting"
                      : "neutral"
                }
              >
                {row.bookingStatus}
              </Badge>
              {row.bookingStatus === "Completed" && (
                <span className="text-xs text-muted-foreground">
                  Payment {row.paymentStatus.toLowerCase()}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function AnalyticsDashboard({ detailed = false }: { detailed?: boolean }) {
  const account = useDashboardAccount();
  const [period, setPeriod] = useState(allTime);
  const query = useQuery({
    queryKey: ["analytics", account.user.id, account.role, "overview", period],
    queryFn: ({ signal }) => getOverview(account, period, signal),
    retry: false,
    gcTime: 0,
  });
  const report = query.data;
  return (
    <div className="space-y-5">
      <DashboardWelcome detailed={detailed} />
      <DateFilter period={period} onChange={setPeriod} />
      {query.isError || query.isPaused ? (
        <Card className="items-start gap-4 p-6">
          <p role="alert">
            {query.error instanceof AnalyticsError
              ? query.error.message
              : "Couldn’t load your report. Check your connection and try again."}
          </p>
          <Button onClick={() => void query.refetch()}>Try again</Button>
        </Card>
      ) : !report ? (
        <div role="status" aria-label="Loading analytics" className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((key) => (
              <Skeleton key={key} className="h-36 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : (
        <>
          <Summary report={report} />
          {report.monthly.length ? (
            <>
              <Charts report={report} detailed={detailed} />
              {report.recent.length > 0 && <RecentBookings report={report} />}
            </>
          ) : report.scope === "Customer" && !period.dateFrom && !period.dateTo ? (
            <FirstBooking />
          ) : (
            <Card>
              <EmptyState
                icon={CalendarDays}
                title="No activity in this period"
                description="There are no new bookings, verified payments or refunds for these dates."
              >
                {period.dateFrom || period.dateTo ? (
                  <Button onClick={() => setPeriod(allTime)}>Show all dates</Button>
                ) : account.role === "Manager" ? (
                  <Button asChild>
                    <Link href={dashboardPaths.Manager + "/packages"}>Manage packages</Link>
                  </Button>
                ) : null}
              </EmptyState>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
