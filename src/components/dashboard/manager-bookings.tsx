"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { dhakaToday } from "@/lib/booking";
import Link from "next/link";
import { toast } from "sonner";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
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
import { formatPrice } from "@/lib/catalogue";
import {
  advanceManagerBooking,
  decideManagerBooking,
  getManagerBooking,
  isPaymentEligible,
  listManagerBookings,
  managerNextStatus,
  ManagerBookingsError,
  type ManagerBooking,
} from "@/lib/manager-bookings";
import { usePrefersReducedMotion } from "@/components/ui/motion";

const pageSize = 10;
const requestFilters = [
  "All requests",
  "Pending",
  "Awaiting Payment",
  "Confirmed",
  "Rejected",
  "Cancelled",
] as const;
const eventFilters = [
  "All events",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
] as const;
type Decision = "accept" | "reject";

function formatEventDate(value: string) {
  const date = new Date(value + "T12:00:00+06:00");
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

function errorMessage(error: Error | null | undefined) {
  return error instanceof ManagerBookingsError
    ? error.message
    : "We couldn’t reach your bookings. Check your connection and try again.";
}

function StatusPill({ status }: { status: string }) {
  const tone: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-800 ring-amber-200",
    "Awaiting Payment": "bg-orange-50 text-orange-800 ring-orange-200",
    Confirmed: "bg-sky-50 text-sky-800 ring-sky-200",
    Preparation: "bg-indigo-50 text-indigo-800 ring-indigo-200",
    "In Progress": "bg-violet-50 text-violet-800 ring-violet-200",
    Completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    Paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    Failed: "bg-rose-50 text-rose-800 ring-rose-200",
    Rejected: "bg-rose-50 text-rose-800 ring-rose-200",
    Cancelled: "bg-slate-100 text-slate-700 ring-slate-200",
  };
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ring-1 ring-inset ${tone[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"}`}
    >
      {status}
    </span>
  );
}

function PageHeading({
  title,
  description,
  eyebrow,
}: {
  title: string;
  description: string;
  eyebrow: string;
}) {
  return (
    <header className="mb-7">
      <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-[2.4rem]">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
    </header>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
      {children}
    </section>
  );
}

function customerName(booking: ManagerBooking) {
  return (
    booking.customer?.name ??
    booking.customer?.displayName ??
    booking.customerName ??
    booking.event?.customerName ??
    "Customer"
  );
}

function eventDate(booking: ManagerBooking) {
  return booking.event?.eventDate ?? booking.eventDate;
}

function guestCount(booking: ManagerBooking) {
  return booking.event?.guestCount ?? booking.guestCount;
}

function venue(booking: ManagerBooking) {
  return booking.event?.venue ?? booking.venue;
}

function eventType(booking: ManagerBooking) {
  return booking.event?.eventType ?? booking.eventType ?? "Event";
}

function Timeline({ booking, compact = false }: { booking: ManagerBooking; compact?: boolean }) {
  const entries = booking.progress ?? booking.history ?? [];
  const service = ["Confirmed", "Preparation", "In Progress", "Completed"];
  const closed = booking.bookingStatus === "Cancelled" || booking.bookingStatus === "Rejected";
  const paymentStage =
    booking.bookingStatus === "Pending" ||
    booking.bookingStatus === "Awaiting Payment" ||
    entries.some((entry) => (entry.to ?? entry.status) === "Awaiting Payment");
  const stages = compact
    ? service
    : [
        "Pending",
        ...(paymentStage ? ["Awaiting Payment"] : []),
        ...(closed ? [booking.bookingStatus] : service),
      ];
  const index = stages.indexOf(booking.bookingStatus);
  const reduced = usePrefersReducedMotion();
  return (
    <ol
      aria-label={`Event progress for ${booking.reference}`}
      className={compact ? "flex items-start pt-2" : "space-y-0"}
    >
      {stages.map((stage, stageIndex) => {
        const done = index >= stageIndex;
        const active = booking.bookingStatus === stage;
        const entry = entries.find((item) => item.to === stage || item.status === stage);
        const timestamp = entry?.at ?? entry?.timestamp;
        return (
          <motion.li
            key={stage}
            initial={reduced ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.18, delay: reduced ? 0 : stageIndex * 0.035 }}
            className={
              compact
                ? "relative flex min-w-0 flex-1 flex-col items-center px-1 text-center"
                : "relative flex min-h-16 gap-4"
            }
          >
            {compact ? (
              <>
                {stageIndex > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-3 right-1/2 left-0 h-px ${index >= stageIndex ? "bg-emerald-300" : "bg-[#e3e8e3]"}`}
                  />
                )}
                {stageIndex < stages.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-3 right-0 left-1/2 h-px ${index > stageIndex ? "bg-emerald-300" : "bg-[#e3e8e3]"}`}
                  />
                )}
                <span
                  className={`relative z-10 grid size-6 place-items-center rounded-full ring-1 ${done ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-[#7b8780] ring-[#dce3dc]"}`}
                >
                  {done ? <Check aria-hidden="true" className="size-3.5" /> : stageIndex + 1}
                </span>
                <span
                  className={`mt-2 text-[10px] leading-tight ${active ? "font-bold text-[#34473c]" : "text-muted-foreground"}`}
                >
                  {stage}
                </span>
              </>
            ) : (
              <>
                {stageIndex < stages.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-8 left-[13px] h-full w-px ${index > stageIndex ? "bg-emerald-300" : "bg-[#e3e8e3]"}`}
                  />
                )}
                <span
                  className={`relative z-10 mt-0.5 grid size-7 shrink-0 place-items-center rounded-full ring-1 ${done ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-[#7b8780] ring-[#dce3dc]"}`}
                >
                  {done ? (
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                  ) : (
                    <span className="size-2 rounded-full bg-current" />
                  )}
                </span>
                <span className="min-w-0 flex-1 pb-5">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-sm font-semibold ${done ? "text-[#34473c]" : "text-[#849088]"}`}
                    >
                      {stage}
                    </span>
                    {timestamp && (
                      <time className="text-xs text-muted-foreground" dateTime={timestamp}>
                        {formatEventDate(timestamp.slice(0, 10))}
                      </time>
                    )}
                  </span>
                  {active && (
                    <span className="mt-1 block text-xs text-muted-foreground">Current status</span>
                  )}
                </span>
              </>
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}

function BookingDetails({ booking }: { booking: ManagerBooking }) {
  const snapshot = booking.snapshot;
  const event = booking.event;
  const menu = snapshot.menu ?? [];
  const details: [string, string][] = [
    ["Booking reference", booking.reference],
    ["Event type", eventType(booking)],
    ["Event date", formatEventDate(eventDate(booking))],
    ["Guests", String(guestCount(booking))],
    ["Venue", venue(booking)],
    [
      "Customer contact",
      event?.contact ??
        booking.contact ??
        booking.customer?.phone ??
        booking.customerPhone ??
        "Not provided",
    ],
    ["Customer email", booking.customer?.email ?? booking.customerEmail ?? "Not provided"],
    ["Business", snapshot.businessName ?? "FeastWeave partner"],
    [
      "Package version",
      snapshot.packageVersion ? String(snapshot.packageVersion) : "Not available",
    ],
    ["Package category", snapshot.categoryName ?? "Not specified"],
    ["Minimum guests", snapshot.minGuests ? String(snapshot.minGuests) : "Not specified"],
    ["Price per guest", formatPrice(snapshot.unitPriceMinor)],
    ["Guest count × rate", `${guestCount(booking)} × ${formatPrice(snapshot.unitPriceMinor)}`],
    ["Immutable booking total", formatPrice(snapshot.totalMinor)],
  ];
  return (
    <div className="space-y-6">
      <section>
        <h3 className="font-heading text-base font-semibold text-[#23372f]">Customer & event</h3>
        <dl className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <DetailItem label="Customer" value={customerName(booking)} />
          {details.slice(0, 7).map(([label, value]) => (
            <DetailItem key={label} label={label} value={value} />
          ))}
          {(event?.specialRequirements ?? booking.specialRequirements) && (
            <DetailItem
              label="Special requirements"
              value={event?.specialRequirements ?? booking.specialRequirements ?? ""}
            />
          )}
        </dl>
      </section>

      <section className="border-t border-[#edf0eb] pt-5">
        <h3 className="font-heading text-base font-semibold text-[#23372f]">
          Package & original terms
        </h3>
        <p className="mt-2 text-sm font-medium text-[#526359]">{snapshot.name}</p>
        {snapshot.description && (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {snapshot.description}
          </p>
        )}
        <dl className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
          {details.slice(7).map(([label, value]) => (
            <DetailItem key={label} label={label} value={value} />
          ))}
          {snapshot.additionalInfo && (
            <DetailItem label="Package notes" value={snapshot.additionalInfo} />
          )}
        </dl>
        {menu.length > 0 ? (
          <ul className="mt-4 divide-y rounded-xl border border-[#edf0eb] px-4">
            {menu.map((item) => (
              <li key={item.id} className="py-3">
                <p className="text-sm font-semibold text-[#34473c]">{item.name}</p>
                {item.foodCategory && (
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.foodCategory}</p>
                )}
                {item.description && (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            No menu details were included in this response.
          </p>
        )}
      </section>

      <section className="border-t border-[#edf0eb] pt-5">
        <h3 className="font-heading text-base font-semibold text-[#23372f]">Event timeline</h3>
        <div className="mt-4">
          <Timeline booking={booking} />
        </div>
      </section>

      <section className="rounded-xl bg-[#f7f8f6] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Payment status</p>
            <div className="mt-1">
              <StatusPill status={booking.paymentStatus} />
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-muted-foreground">Payment eligibility</p>
            <p className="mt-1 text-sm font-semibold text-[#34473c]">
              {isPaymentEligible(booking)
                ? "Customer can pay now"
                : booking.bookingStatus === "Pending"
                  ? "After acceptance"
                  : "No payment available"}
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {booking.bookingStatus === "Awaiting Payment"
            ? "The booking will be confirmed once payment is verified."
            : "The original booking total stays fixed as the event progresses."}
        </p>
      </section>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium wrap-anywhere text-[#34473c]">{value}</dd>
    </div>
  );
}

function BookingDrawer({
  id,
  initialBooking,
  onClose,
  onDecision,
  onAdvance,
  busy,
}: {
  id: string | null;
  initialBooking?: ManagerBooking;
  onClose: () => void;
  onDecision: (decision: Decision, booking: ManagerBooking) => void;
  onAdvance: (booking: ManagerBooking) => void;
  busy: boolean;
}) {
  const account = useDashboardAccount();
  const detail = useQuery({
    queryKey: ["manager-booking", id, account.user.id],
    queryFn: ({ signal }) => getManagerBooking(id!, signal),
    enabled: !!id,
    retry: false,
  });
  const booking = detail.data ?? initialBooking;
  const nextStatus = booking ? managerNextStatus(booking.bookingStatus) : undefined;
  const early = booking?.bookingStatus === "Preparation" && eventDate(booking) > dhakaToday();
  return (
    <Drawer open={!!id} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="max-w-2xl gap-5 p-5 sm:p-7">
        <DrawerHeader className="pr-10">
          <DrawerTitle>{booking?.snapshot.name ?? "Booking details"}</DrawerTitle>
          <DrawerDescription>
            {booking
              ? `${booking.reference} · ${customerName(booking)} · ${formatEventDate(eventDate(booking))}`
              : "Review the complete customer request and original booking terms."}
          </DrawerDescription>
        </DrawerHeader>
        {detail.isPending ? (
          <div role="status" aria-label="Loading booking details" className="space-y-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        ) : detail.isError ? (
          <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
            {errorMessage(detail.error)}
            <Button className="mt-3" variant="outline" onClick={() => void detail.refetch()}>
              Try again
            </Button>
          </div>
        ) : booking ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusPill status={booking.bookingStatus} />
              <span className="text-sm font-semibold text-[#34473c]">
                {formatPrice(booking.snapshot.totalMinor)}
              </span>
            </div>
            <BookingDetails booking={booking} />
            {booking.bookingStatus === "Pending" ? (
              <div className="flex flex-col-reverse gap-2 border-t border-[#edf0eb] pt-4 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  disabled={busy}
                  className="text-rose-700"
                  onClick={() => onDecision("reject", booking)}
                >
                  Reject request
                </Button>
                <Button disabled={busy} onClick={() => onDecision("accept", booking)}>
                  <Check aria-hidden="true" /> Accept request
                </Button>
              </div>
            ) : nextStatus ? (
              <div className="flex flex-col-reverse gap-2 border-t border-[#edf0eb] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Next: {nextStatus}. The customer’s payment status will remain unchanged.
                </p>
                {early && <p className="text-sm">Service starts on the event date.</p>}
                <Button disabled={busy || early} onClick={() => onAdvance(booking)}>
                  Move to {nextStatus} <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <p role="alert" className="text-sm text-muted-foreground">
            Booking details are unavailable.
          </p>
        )}
      </DrawerContent>
    </Drawer>
  );
}

export function ManagerBookingRequests({ initialId }: { initialId?: string } = {}) {
  return <ManagerBookingWorkspace view="requests" initialId={initialId} />;
}

export function ManagerConfirmedEvents({ calendar = false }: { calendar?: boolean } = {}) {
  return <ManagerBookingWorkspace view={calendar ? "calendar" : "events"} />;
}

function ManagerBookingWorkspace({
  view,
  initialId,
}: {
  view: "requests" | "events" | "calendar";
  initialId?: string;
}) {
  const [month, setMonth] = useState(() => dhakaToday().slice(0, 7));
  const account = useDashboardAccount();
  const queries = useQueryClient();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(initialId ?? null);
  const [confirm, setConfirm] = useState<{ booking: ManagerBooking; decision?: Decision } | null>(
    null,
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const bookings = useQuery({
    queryKey: ["manager-bookings", account.user.id, view, term, status, page, month],
    queryFn: ({ signal }) =>
      listManagerBookings({
        view,
        month,
        page,
        pageSize,
        search: term || undefined,
        bookingStatus: status === "All" ? undefined : status,
        signal,
      }),
    enabled: account.role === "Manager",
    retry: false,
    staleTime: 15_000,
  });
  const decisionMutation = useMutation({
    mutationFn: ({ booking, decision }: { booking: ManagerBooking; decision: Decision }) =>
      decideManagerBooking(booking, decision),
    onSuccess: async (booking, variables) => {
      toast.success(
        variables.decision === "accept"
          ? "Request accepted. Awaiting customer payment."
          : "Request rejected.",
      );
      setConfirm(null);
      setSelectedId(null);
      await Promise.all([
        queries.invalidateQueries({ queryKey: ["manager-bookings"] }),
        queries.invalidateQueries({ queryKey: ["manager-booking", variables.booking.id] }),
        queries.invalidateQueries({ queryKey: ["notifications", account.user.id] }),
        queries.invalidateQueries({ queryKey: ["analytics", account.user.id] }),
        queries.invalidateQueries({ queryKey: ["manager-awaiting-payment", account.user.id] }),
        queries.invalidateQueries({ queryKey: ["manager-payment-summary", account.user.id] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error(errorMessage(error));
      void queries.invalidateQueries({ queryKey: ["manager-bookings"] });
      if (confirm)
        void queries.invalidateQueries({ queryKey: ["manager-booking", confirm.booking.id] });
    },
  });
  const progressMutation = useMutation({
    mutationFn: (booking: ManagerBooking) => advanceManagerBooking(booking),
    onSuccess: async (booking, previous) => {
      toast.success(`Event moved to ${booking.bookingStatus}.`);
      setConfirm(null);
      setSelectedId(booking.id);
      await Promise.all([
        queries.invalidateQueries({ queryKey: ["manager-bookings"] }),
        queries.invalidateQueries({ queryKey: ["manager-booking", previous.id] }),
        queries.invalidateQueries({ queryKey: ["notifications", account.user.id] }),
        queries.invalidateQueries({ queryKey: ["analytics", account.user.id] }),
        queries.invalidateQueries({ queryKey: ["manager-awaiting-payment", account.user.id] }),
        queries.invalidateQueries({ queryKey: ["manager-payment-summary", account.user.id] }),
      ]);
    },
    onError: (error: Error) => {
      toast.error(errorMessage(error));
      void queries.invalidateQueries({ queryKey: ["manager-bookings"] });
      if (confirm)
        void queries.invalidateQueries({ queryKey: ["manager-booking", confirm.booking.id] });
    },
  });

  if (account.role !== "Manager") return null;
  const rows = bookings.data?.data ?? [];
  const groupedEvents = [
    {
      title: "Upcoming and scheduled",
      items: rows.filter((row) => row.bookingStatus === "Confirmed"),
    },
    {
      title: "In preparation and service",
      items: rows.filter(
        (row) => row.bookingStatus === "Preparation" || row.bookingStatus === "In Progress",
      ),
    },
    { title: "Completed events", items: rows.filter((row) => row.bookingStatus === "Completed") },
  ];
  const heading =
    view === "calendar"
      ? "Event calendar"
      : view === "requests"
        ? "Booking requests"
        : "Confirmed events";
  const isPending = decisionMutation.isPending || progressMutation.isPending;
  const triggerDecision = (decision: Decision, booking: ManagerBooking) =>
    setConfirm({ booking, decision });
  const triggerAdvance = (booking: ManagerBooking) => setConfirm({ booking });

  return (
    <div>
      <PageHeading
        eyebrow="Manager workspace"
        title={heading}
        description={
          view === "calendar"
            ? "Upcoming confirmed bookings by event date in Dhaka."
            : view === "requests"
              ? "Review requests and track accepted bookings until payment is verified."
              : "Track confirmed events through preparation, service, and completion."
        }
      />
      {view !== "requests" && (
        <Link
          href={view === "calendar" ? "/dashboard/manager/events" : "/dashboard/manager/calendar"}
          className="mb-4 inline-block text-sm font-semibold text-forest underline"
        >
          {view === "calendar" ? "View all service stages" : "Open event calendar"}
        </Link>
      )}
      <Panel>
        <div className="flex flex-col gap-4 border-b border-[#edf0eb] px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#23372f]">
              {view === "requests" ? "Requests" : "Your events"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {bookings.data?.meta.total ?? "—"}{" "}
              {view === "requests" ? "booking requests" : "events"}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative block w-full sm:w-64">
              <Search
                aria-hidden="true"
                className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7b8780]"
              />
              <Input
                aria-label={
                  view === "requests" ? "Search booking requests" : "Search confirmed events"
                }
                placeholder="Search reference, customer or package"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-10"
              />
            </label>
            {view === "calendar" ? (
              <Input
                aria-label="Event month"
                type="month"
                value={month}
                onChange={(event) => {
                  if (/^\d{4}-\d{2}$/.test(event.target.value)) {
                    setMonth(event.target.value);
                    setPage(1);
                  }
                }}
              />
            ) : (
              <>
                <label className="sr-only" htmlFor={view + "-status-filter"}>
                  Filter by status
                </label>
                <select
                  id={`${view}-status-filter`}
                  aria-label="Filter by status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                  className="min-h-11 rounded-xl border border-[#dfe5df] bg-white px-3 text-sm text-[#34473c] outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  {(view === "requests" ? requestFilters : eventFilters).map((filter) => (
                    <option
                      key={filter}
                      value={filter === "All requests" || filter === "All events" ? "All" : filter}
                    >
                      {filter}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
        {bookings.isPending ? (
          <div role="status" aria-label={`Loading ${view}`} className="space-y-3 p-5">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : bookings.isError ? (
          <div className="p-5">
            <div role="alert" className="text-sm text-rose-800">
              {errorMessage(bookings.error)}
            </div>
            <Button variant="outline" className="mt-4" onClick={() => void bookings.refetch()}>
              Try again
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={view === "requests" ? ClipboardList : CalendarDays}
              title={
                term || status !== "All"
                  ? "No matching bookings"
                  : view === "requests"
                    ? "No booking requests yet"
                    : "No confirmed events yet"
              }
              description={
                term || status !== "All"
                  ? "Change your search or status filter to see more results."
                  : view === "requests"
                    ? "New customer requests assigned to your business will appear here."
                    : "Accepted bookings appear here once payment is verified."
              }
            />
          </div>
        ) : view === "calendar" ? (
          <div className="divide-y px-5">
            {Array.from(new Set(rows.map(eventDate))).map((day) => (
              <section key={day} className="grid gap-4 py-5 md:grid-cols-[10rem_1fr]">
                <h3 className="font-heading font-semibold text-forest">{formatEventDate(day)}</h3>
                <ul className="divide-y">
                  {rows
                    .filter((row) => eventDate(row) === day)
                    .map((row) => (
                      <li key={row.id} className="py-2 first:pt-0">
                        <button
                          className="text-left font-semibold wrap-anywhere text-forest hover:underline"
                          onClick={() => setSelectedId(row.id)}
                        >
                          {row.snapshot.name} · {customerName(row)}
                        </button>
                        <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
                          {guestCount(row)} guests · {venue(row)}
                        </p>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        ) : view === "requests" ? (
          <Table label="Manager booking requests" className="min-w-[900px]">
            <TableHeader>
              <TableRow>
                <TableHead>Customer / package</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Guests</TableHead>
                <TableHead>Original total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell>
                    <button className="text-left" onClick={() => setSelectedId(booking.id)}>
                      <span className="block font-semibold text-[#34473c] hover:underline">
                        {customerName(booking)}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {booking.snapshot.name} · {booking.reference}
                      </span>
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="block font-medium text-[#34473c]">{eventType(booking)}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {formatEventDate(eventDate(booking))}
                    </span>
                  </TableCell>
                  <TableCell>{guestCount(booking)}</TableCell>
                  <TableCell className="font-semibold">
                    {formatPrice(booking.snapshot.totalMinor)}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={booking.bookingStatus} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setSelectedId(booking.id)}>
                        Details
                      </Button>
                      {booking.bookingStatus === "Pending" && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-rose-700"
                            disabled={isPending}
                            onClick={() => triggerDecision("reject", booking)}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            disabled={isPending}
                            onClick={() => triggerDecision("accept", booking)}
                          >
                            Accept
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="space-y-7 p-4 sm:p-5">
            {groupedEvents
              .filter((group) => group.items.length)
              .map((group) => (
                <section key={group.title}>
                  <h3 className="mb-3 font-heading font-semibold text-forest">{group.title}</h3>
                  <div className="grid gap-4 xl:grid-cols-2">
                    <AnimatePresence initial={false}>
                      {group.items.map((booking) => (
                        <motion.article
                          key={booking.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="rounded-2xl border border-[#e7e9e4] bg-white p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-semibold tracking-wide text-muted-foreground">
                                {booking.reference}
                              </p>
                              <h3 className="mt-1 font-heading text-lg font-semibold text-[#23372f]">
                                {booking.snapshot.name}
                              </h3>
                              <p className="mt-1 text-sm text-[#65746b]">
                                {customerName(booking)} · {eventType(booking)}
                              </p>
                            </div>
                            <StatusPill status={booking.bookingStatus} />
                          </div>
                          <div className="mt-4 grid gap-3 border-y border-[#edf0eb] py-3 text-sm sm:grid-cols-2">
                            <p className="flex items-center gap-2 text-[#526359]">
                              <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                              {formatEventDate(eventDate(booking))}
                            </p>
                            <p className="flex items-center gap-2 text-[#526359]">
                              <Users className="size-4 shrink-0 text-muted-foreground" />
                              {guestCount(booking)} guests
                            </p>
                            <p className="flex items-center gap-2 text-[#526359]">
                              <MapPin className="size-4 shrink-0 text-muted-foreground" />
                              <span className="truncate">{venue(booking)}</span>
                            </p>
                            <p className="font-semibold text-[#34473c]">
                              {formatPrice(booking.snapshot.totalMinor)}
                            </p>
                          </div>
                          {booking.bookingStatus !== "Completed" &&
                            eventDate(booking) < dhakaToday() && (
                              <p className="mt-3 text-sm font-medium text-amber-900">
                                Event date has passed. Check the service status.
                              </p>
                            )}
                          <Timeline booking={booking} compact />
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-muted-foreground">
                              Payment: {booking.paymentStatus}
                            </p>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedId(booking.id)}
                              >
                                Details
                              </Button>
                              {managerNextStatus(booking.bookingStatus) && (
                                <Button
                                  size="sm"
                                  disabled={
                                    isPending ||
                                    (booking.bookingStatus === "Preparation" &&
                                      eventDate(booking) > dhakaToday())
                                  }
                                  onClick={() => triggerAdvance(booking)}
                                >
                                  Advance event <ArrowRight aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </motion.article>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              ))}
          </div>
        )}
        {!bookings.isPending && !bookings.isError && (bookings.data?.meta.totalPages ?? 0) > 1 && (
          <nav
            aria-label={`${view} pages`}
            className="flex items-center justify-between border-t border-[#edf0eb] px-5 py-4"
          >
            <p className="text-xs text-muted-foreground">
              Page {page} of {bookings.data?.meta.totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                <ChevronLeft aria-hidden="true" /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= (bookings.data?.meta.totalPages ?? 1)}
                onClick={() => setPage((value) => value + 1)}
              >
                Next <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
      </Panel>
      <BookingDrawer
        id={selectedId}
        initialBooking={rows.find((booking) => booking.id === selectedId)}
        onClose={() => setSelectedId(null)}
        onDecision={(decision, booking) => triggerDecision(decision, booking)}
        onAdvance={triggerAdvance}
        busy={isPending}
      />
      <Dialog open={!!confirm} onOpenChange={(open) => !open && !isPending && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirm?.decision === "accept"
                ? "Accept this booking request?"
                : confirm?.decision === "reject"
                  ? "Reject this booking request?"
                  : `Move event to ${confirm ? managerNextStatus(confirm.booking.bookingStatus) : "the next stage"}?`}
            </DialogTitle>
            <DialogDescription>
              {confirm?.decision === "accept"
                ? "The customer can pay once you accept. The booking is confirmed after payment is verified. The original price and menu stay fixed."
                : confirm?.decision === "reject"
                  ? "This request will be closed and the customer will be notified. This decision cannot be undone."
                  : "The event will move forward one stage. The payment status will stay the same."}
            </DialogDescription>
          </DialogHeader>
          {confirm && (decisionMutation.isError || progressMutation.isError) && (
            <p role="alert" className="text-sm text-rose-800">
              {errorMessage(decisionMutation.error ?? progressMutation.error)}
            </p>
          )}
          {confirm && (
            <div className="rounded-xl bg-[#f7f8f6] p-4 text-sm">
              <p className="font-semibold text-[#34473c]">{confirm.booking.snapshot.name}</p>
              <p className="mt-1 text-muted-foreground">
                {confirm.booking.reference} · {customerName(confirm.booking)} ·{" "}
                {formatEventDate(eventDate(confirm.booking))}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={isPending} onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant={confirm?.decision === "reject" ? "destructive" : "default"}
              loading={isPending}
              disabled={!confirm}
              onClick={() => {
                if (!confirm) return;
                if (confirm.decision) {
                  decisionMutation.mutate({
                    booking: confirm.booking,
                    decision: confirm.decision,
                  });
                } else {
                  progressMutation.mutate(confirm.booking);
                }
              }}
            >
              {confirm?.decision === "accept"
                ? "Confirm acceptance"
                : confirm?.decision === "reject"
                  ? "Reject request"
                  : "Confirm status change"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
