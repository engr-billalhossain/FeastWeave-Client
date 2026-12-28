"use client";

import { useEffect, useMemo, useState } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { PaymentDetails, paymentDate } from "./payment-details";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Search,
  Star,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Catalogue, CatalogueSkeleton } from "@/components/catalogue/catalogue";
import { EmailSettings } from "@/components/auth/email-settings";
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
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea } from "@/components/ui/input";
import { PhotoPicker } from "@/components/ui/photo-picker";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MetricCard } from "@/components/dashboard/metric-card";
import { AnalyticsError, formatMinor, getPaymentSummary } from "@/lib/analytics";
import { cancelBooking } from "@/lib/booking";
import { formatPrice } from "@/lib/catalogue";
import { uploadImage } from "@/lib/media";
import { useViewer } from "@/lib/auth-client";
import {
  canCustomerPay,
  createCustomerCheckout,
  CustomerDashboardError,
  getCustomerBooking,
  getCustomerBookings,
  getCustomerPayments,
  getCustomerProfile,
  hasOutstandingBalance,
  submitCustomerReview,
  updateCustomerProfile,
  type CustomerBooking,
  type CustomerProfile,
} from "@/lib/customer-dashboard";
import { usePrefersReducedMotion } from "@/components/ui/motion";

const root = "/dashboard/customer";
const pageSize = 10;

function message(error: Error | null | undefined) {
  return error instanceof CustomerDashboardError || error instanceof AnalyticsError
    ? error.message
    : "We couldn’t reach your dashboard data. Check your connection and try again.";
}

function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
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

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] ${className}`}
    >
      {children}
    </section>
  );
}

function SectionTitle({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf0eb] px-5 py-5 sm:px-6">
      <div>
        <h2 className="font-heading text-base font-semibold text-[#23372f]">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-forest hover:underline"
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </div>
  );
}

function RetryPanel({ error, retry }: { error: Error | null; retry: () => void }) {
  return (
    <Panel className="p-6">
      <div role="alert" className="text-sm text-[#8b3a32]">
        {message(error)}
      </div>
      <Button variant="outline" className="mt-4" onClick={retry}>
        Try again
      </Button>
    </Panel>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-800 ring-amber-200",
    "Awaiting Payment": "bg-orange-50 text-orange-800 ring-orange-200",
    Confirmed: "bg-sky-50 text-sky-800 ring-sky-200",
    Preparation: "bg-indigo-50 text-indigo-800 ring-indigo-200",
    "In Progress": "bg-violet-50 text-violet-800 ring-violet-200",
    Completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    Paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    Failed: "bg-rose-50 text-rose-800 ring-rose-200",
    Refunded: "bg-slate-100 text-slate-700 ring-slate-200",
    Rejected: "bg-rose-50 text-rose-800 ring-rose-200",
    Cancelled: "bg-slate-100 text-slate-700 ring-slate-200",
  };
  return (
    <span
      aria-label={`Status: ${status}`}
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ring-1 ring-inset ${styles[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"}`}
    >
      {status}
    </span>
  );
}

export function CustomerPackages() {
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Customer workspace"
        title="Explore packages"
        description="Find a menu for your next gathering, then send a booking request."
      />
      <Suspense fallback={<CatalogueSkeleton />}>
        <Catalogue basePath={`${root}/packages`} />
      </Suspense>
    </div>
  );
}

function BookingTable({ bookings }: { bookings: CustomerBooking[] }) {
  return (
    <div className="px-3 py-3 sm:px-5">
      <Table label="Bookings" className="min-w-[48rem]">
        <TableHeader>
          <TableRow>
            <TableHead>Package</TableHead>
            <TableHead>Event date</TableHead>
            <TableHead>Guests</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Booking</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>
              <span className="sr-only">Open booking</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bookings.map((booking) => (
            <TableRow key={booking.id}>
              <TableCell className="font-semibold text-[#34473c]">
                {booking.snapshot.name}
              </TableCell>
              <TableCell>{formatDate(booking.event?.eventDate ?? booking.eventDate)}</TableCell>
              <TableCell>{booking.event?.guestCount ?? booking.guestCount}</TableCell>
              <TableCell>{formatPrice(booking.snapshot.totalMinor)}</TableCell>
              <TableCell>
                <StatusBadge status={booking.bookingStatus} />
              </TableCell>
              <TableCell>
                <StatusBadge status={booking.paymentStatus} />
              </TableCell>
              <TableCell>
                <Button asChild variant="outline" size="sm">
                  <Link href={`${root}/bookings/${encodeURIComponent(booking.id)}`}>Details</Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-BD", { day: "numeric", month: "short", year: "numeric" }).format(
        date,
      );
}

function Pager({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="Booking pages"
      className="flex items-center justify-between border-t border-[#edf0eb] px-5 py-4"
    >
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

export function CustomerBookings() {
  const account = useDashboardAccount();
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
  const bookings = useQuery({
    queryKey: ["customer-bookings", account.user.id, term, page],
    queryFn: ({ signal }) => getCustomerBookings({ page, pageSize, q: term || undefined, signal }),
    retry: false,
    staleTime: 15_000,
  });
  return (
    <div>
      <PageHeading
        eyebrow="Customer workspace"
        title="My bookings"
        description="Search requests, follow event progress, and review payment details."
      />
      <Panel>
        <div className="flex flex-col gap-4 border-b border-[#edf0eb] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#23372f]">All bookings</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {bookings.data?.meta.total ?? "—"} total requests
            </p>
          </div>
          <label className="relative block w-full sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7b8780]"
            />
            <Input
              aria-label="Search my bookings"
              placeholder="Search package or reference"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-10"
            />
          </label>
        </div>
        {bookings.isPending ? (
          <div role="status" aria-label="Loading bookings" className="space-y-3 p-5">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : bookings.isError ? (
          <div className="p-5">
            <RetryPanel error={bookings.error} retry={() => void bookings.refetch()} />
          </div>
        ) : bookings.data.data.length ? (
          <>
            <BookingTable bookings={bookings.data.data} />
            <Pager page={page} totalPages={bookings.data.meta.totalPages} onPage={setPage} />
          </>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={search ? Search : ClipboardList}
              title={search ? "No matching bookings" : "No bookings yet"}
              description={
                search
                  ? "Try another package name or booking reference."
                  : "Your event requests will appear here after you book a package."
              }
            >
              {!search && (
                <Button asChild>
                  <Link href={`${root}/packages`}>Explore packages</Link>
                </Button>
              )}
            </EmptyState>
          </div>
        )}
      </Panel>
    </div>
  );
}

function CancelAction({
  booking,
  onCancelled,
}: {
  booking: CustomerBooking;
  onCancelled: () => void;
}) {
  const account = useDashboardAccount();
  const [open, setOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: () => cancelBooking(booking.id, booking.version),
    onSuccess: () => {
      toast.success("Booking cancelled.");
      setOpen(false);
      onCancelled();
    },
    onError: (error: Error) => {
      toast.error(error.message || "Couldn’t cancel this booking.");
      onCancelled();
    },
  });
  const belongsToAccount = booking.customerId === account.profileId;
  if (
    !belongsToAccount ||
    !["Pending", "Awaiting Payment"].includes(booking.bookingStatus) ||
    !["Pending", "Failed"].includes(booking.paymentStatus) ||
    booking.activeAttemptId ||
    booking.reconciliationRequired ||
    !booking.actions.includes("cancel")
  )
    return null;
  return (
    <>
      <Button variant="outline" className="text-rose-700" onClick={() => setOpen(true)}>
        Cancel booking
      </Button>
      <Dialog open={open} onOpenChange={(value) => !mutation.isPending && setOpen(value)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this booking?</DialogTitle>
            <DialogDescription>
              This will cancel your booking. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={mutation.isPending} onClick={() => setOpen(false)}>
              Keep booking
            </Button>
            <Button
              variant="destructive"
              loading={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              Yes, cancel booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PaymentAction({ booking }: { booking: CustomerBooking }) {
  const queries = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const mutation = useMutation({
    mutationFn: () => {
      if (!canCustomerPay(booking)) throw new Error("Payment is unavailable for this booking.");
      return createCustomerCheckout(booking.id, idempotencyKey);
    },
    onSuccess: (url) => {
      if (url) window.location.assign(url);
      else {
        toast.info("We’re verifying your payment request. Check payment history for updates.");
        void queries.invalidateQueries({ queryKey: ["customer-booking", booking.id] });
        void queries.invalidateQueries({ queryKey: ["customer-payments"] });
      }
    },
    onError: (error: Error) => toast.error(error.message || "Couldn’t start checkout."),
    onSettled: () => {
      for (const key of [
        "customer-booking",
        "customer-payments",
        "customer-awaiting-payment",
        "customer-bookings",
      ])
        void queries.invalidateQueries({ queryKey: [key] });
    },
  });
  if (booking.reconciliationRequired || booking.activeAttemptId) {
    return (
      <p className="text-sm text-amber-900" role="status">
        {booking.reconciliationRequired
          ? "Payment under review. Contact support if you need help."
          : "Verifying payment. Please wait before trying again."}
      </p>
    );
  }
  if (!canCustomerPay(booking)) return null;
  return (
    <>
      <Button loading={mutation.isPending} onClick={() => mutation.mutate()}>
        <CreditCard aria-hidden="true" />{" "}
        {booking.paymentStatus === "Failed" ? "Retry full payment" : "Pay full amount"}
      </Button>
      {mutation.isError && (
        <p role="alert" className="basis-full text-sm text-rose-800">
          {mutation.error.message}
        </p>
      )}
    </>
  );
}

function Timeline({ booking }: { booking: CustomerBooking }) {
  const entries = booking.progress ?? booking.history ?? [];
  const terminal = booking.bookingStatus === "Cancelled" || booking.bookingStatus === "Rejected";
  const paymentStage =
    booking.bookingStatus === "Pending" ||
    booking.bookingStatus === "Awaiting Payment" ||
    entries.some((entry) => (entry.to ?? entry.status) === "Awaiting Payment");
  const stages = [
    "Pending",
    ...(paymentStage ? ["Awaiting Payment"] : []),
    ...(terminal
      ? [booking.bookingStatus]
      : ["Confirmed", "Preparation", "In Progress", "Completed"]),
  ];
  const completedThrough = stages.indexOf(booking.bookingStatus);
  const reduced = usePrefersReducedMotion();
  return (
    <Panel>
      <SectionTitle
        title="Event progress"
        description={
          terminal ? "This request has ended." : "Follow each step from request to completion."
        }
      />
      <ol aria-label="Event progress timeline" className="space-y-0 px-5 py-5 sm:px-6">
        {stages.map((stage, index) => {
          const done = index <= completedThrough;
          const matching = entries.find((item) => item.to === stage || item.status === stage);
          const time = matching?.at ?? matching?.timestamp;
          return (
            <motion.li
              key={stage}
              initial={reduced ? false : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: reduced ? 0 : 0.18, delay: reduced ? 0 : index * 0.035 }}
              className="relative flex min-h-16 gap-4"
            >
              {index < stages.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-8 left-[13px] h-full w-px ${done && index < completedThrough ? "bg-emerald-300" : "bg-[#e3e8e3]"}`}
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
                <span className="flex flex-wrap items-center justify-between gap-x-3">
                  <span
                    className={`text-sm font-semibold ${done ? "text-[#34473c]" : "text-[#849088]"}`}
                  >
                    {stage}
                  </span>
                  {time && (
                    <time className="text-xs text-muted-foreground" dateTime={time}>
                      {formatDate(time.slice(0, 10))}
                    </time>
                  )}
                </span>
                {stage === booking.bookingStatus && (
                  <span className="mt-1 block text-xs text-muted-foreground">Current status</span>
                )}
              </span>
            </motion.li>
          );
        })}
        {terminal && (
          <li className="flex items-center gap-4 py-2">
            <span className="grid size-7 place-items-center rounded-full bg-rose-50 text-rose-700">
              <XCircle aria-hidden="true" className="size-4" />
            </span>
            <StatusBadge status={booking.bookingStatus} />
          </li>
        )}
      </ol>
    </Panel>
  );
}

export function CustomerBookingDetail({ bookingId }: { bookingId: string }) {
  const account = useDashboardAccount();
  const queries = useQueryClient();
  const bookingKey = ["customer-booking", bookingId, account.user.id];
  const bookingQuery = useQuery<CustomerBooking>({
    queryKey: bookingKey,
    refetchInterval: (query) => (query.state.data?.activeAttemptId ? 15000 : false),
    queryFn: ({ signal }) => getCustomerBooking(bookingId, signal),
    retry: false,
    staleTime: 15_000,
  });
  const booking = bookingQuery.data;
  const owned = booking && booking.customerId === account.profileId;
  const [attemptPage, setAttemptPage] = useState(1);
  const history = useQuery({
    queryKey: [
      "customer-payments",
      account.user.id,
      "booking",
      bookingId,
      attemptPage,
      booking?.version,
    ],
    enabled: Boolean(
      owned && (hasOutstandingBalance(booking) || booking.paymentStatus !== "Pending"),
    ),
    queryFn: ({ signal }) =>
      getCustomerPayments({ bookingId, page: attemptPage, pageSize: 10, signal }),
    retry: false,
  });
  const attempts = history.data?.data ?? booking?.payments ?? [];
  const reviewed = () => {
    queries.setQueryData<CustomerBooking>(bookingKey, (current) =>
      current ? { ...current, reviewSubmitted: true } : current,
    );
  };
  const cancel = () => {
    void queries.invalidateQueries({ queryKey: ["customer-booking", bookingId] });
    void queries.invalidateQueries({ queryKey: ["customer-bookings"] });
    void queries.invalidateQueries({ queryKey: ["customer-awaiting-payment", account.user.id] });
    void queries.invalidateQueries({ queryKey: ["notifications", account.user.id] });
    void queries.invalidateQueries({ queryKey: ["analytics", account.user.id] });
  };
  if (bookingQuery.isPending) {
    return (
      <div role="status" aria-label="Loading booking details" className="space-y-5">
        <Skeleton className="h-20 w-80 max-w-full" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  if (bookingQuery.isError)
    return <RetryPanel error={bookingQuery.error} retry={() => void bookingQuery.refetch()} />;
  if (!booking || !owned) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Booking not found"
        description="This booking may have been removed or is not available to your account."
      >
        <Button asChild variant="outline">
          <Link href={`${root}/bookings`}>Back to my bookings</Link>
        </Button>
      </EmptyState>
    );
  }
  const closed = booking.bookingStatus === "Rejected" || booking.bookingStatus === "Cancelled";
  const outstanding = hasOutstandingBalance(booking);
  const event = booking.event;
  const date = event?.eventDate ?? booking.eventDate;
  const guestCount = event?.guestCount ?? booking.guestCount;
  const venue = event?.venue ?? booking.venue;
  const instructions = event?.specialRequirements ?? booking.specialRequirements;
  const menu = booking.snapshot.menu ?? [];
  return (
    <div className="booking-summary space-y-6">
      <p className="hidden font-display text-3xl text-forest print:block">FeastWeave</p>
      <PageHeading
        eyebrow={`Booking ${booking.reference}`}
        title={booking.snapshot.name}
        description={`${event?.eventType ?? booking.eventType ?? "Event"} · ${formatDate(date)} · ${guestCount} guests`}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-5">
          <Panel>
            <SectionTitle
              title="Event details"
              description="The details saved with your original request."
            />
            <dl className="grid gap-x-7 gap-y-5 p-5 sm:grid-cols-2 sm:p-6">
              <Detail label="Booking reference" value={booking.reference} />
              <Detail label="Event date" value={formatDate(date)} />
              <Detail label="Guests" value={String(guestCount)} />
              <Detail label="Venue" value={venue} />
              <Detail label="Contact" value={event?.contact ?? booking.contact ?? "—"} />
              <Detail
                label="Catering partner"
                value={booking.snapshot.businessName ?? "FeastWeave partner"}
              />
              {instructions && <Detail label="Special requirements" value={instructions} />}
            </dl>
          </Panel>
          <Panel>
            <SectionTitle
              title="Your package"
              description="Frozen menu and pricing for this booking."
            />
            <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
              <Detail
                label="Price per guest"
                value={formatPrice(booking.snapshot.unitPriceMinor)}
              />
              <Detail label="Booking total" value={formatPrice(booking.snapshot.totalMinor)} />
            </div>
            {menu.length > 0 && (
              <ul className="divide-y border-t border-[#edf0eb] px-5 sm:px-6">
                {menu.map((item) => (
                  <li key={item.id} className="py-3">
                    <p className="text-sm font-semibold text-[#34473c]">{item.name}</p>
                    {item.description && (
                      <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {history.isError && (
            <RetryPanel error={history.error} retry={() => void history.refetch()} />
          )}
          {history.isFetching && (
            <Skeleton className="h-12" role="status" aria-label="Loading attempts" />
          )}
          {attempts.length > 0 && (
            <Panel>
              <SectionTitle
                title="Payment attempts"
                description="Transactions associated with this booking."
                href={`${root}/payments`}
                linkLabel="Payment history"
              />
              <ul className="divide-y px-5 sm:px-6">
                {attempts.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#34473c]">
                        {payment.reference ?? payment.merchantTransactionId ?? "Payment attempt"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {payment.method ?? "Online payment"}
                        {payment.createdAt ? ` · ${paymentDate(payment.createdAt)}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">
                        {formatPrice(payment.amountMinor)}
                      </span>
                      <StatusBadge status={payment.status} />
                    </div>
                  </li>
                ))}
              </ul>
              <Pager
                page={attemptPage}
                totalPages={history.data?.meta.totalPages ?? 0}
                onPage={setAttemptPage}
              />
            </Panel>
          )}
        </div>
        <div className="space-y-5">
          <Panel className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Booking status</p>
                <div className="mt-2">
                  <StatusBadge status={booking.bookingStatus} />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Payment status</p>
                <div className="mt-2">
                  <StatusBadge status={booking.paymentStatus} />
                </div>
              </div>
            </div>
            <div className="mt-5 border-t border-[#edf0eb] pt-5">
              <p className="text-sm text-muted-foreground">
                {outstanding
                  ? "Total due"
                  : closed
                    ? "No payment due"
                    : booking.paymentStatus === "Paid"
                      ? "Paid in full"
                      : booking.paymentStatus === "Refunded"
                        ? "Refunded"
                        : "Agreed total"}
              </p>
              <p className="mt-1 font-heading text-2xl font-semibold text-[#23372f]">
                {formatPrice(booking.snapshot.totalMinor)}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 print:hidden">
                {owned && !closed && booking.bookingStatus !== "Pending" && (
                  <Button onClick={() => window.print()} variant="outline">
                    Print or save as PDF
                  </Button>
                )}
                {owned && <CancelAction booking={booking} onCancelled={cancel} />}
                <PaymentAction key={`${booking.id}:${booking.version}`} booking={booking} />
                <Button asChild variant="outline">
                  <Link href={`${root}/payments`}>Payment history</Link>
                </Button>
              </div>
              {(booking.bookingStatus === "Pending" ||
                booking.bookingStatus === "Awaiting Payment") && (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {booking.bookingStatus === "Pending"
                    ? "You can pay once the catering partner accepts your request."
                    : "Your booking will be confirmed once payment is verified."}
                </p>
              )}
            </div>
          </Panel>
          <Timeline booking={booking} />
        </div>
      </div>
      <div className="print:hidden">
        <BookingReview key={booking.id} booking={booking} onReviewed={reviewed} />
      </div>
    </div>
  );
}

function BookingReview({
  booking,
  onReviewed,
}: {
  booking: CustomerBooking;
  onReviewed: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [publishConsent, setPublishConsent] = useState(false);
  const [ratingError, setRatingError] = useState("");
  const review = useMutation({
    mutationFn: () => submitCustomerReview(booking.id, { rating, feedback, publishConsent }),
    onSuccess: () => {
      onReviewed();
      toast.success("Thank you for sharing your review.");
    },
    onError: (error: Error) => toast.error(error.message || "Couldn’t submit your review."),
  });

  if (booking.bookingStatus !== "Completed" || booking.paymentStatus !== "Paid") return null;
  if (booking.reviewSubmitted && !review.isSuccess) {
    return (
      <Panel className="max-w-3xl">
        <SectionTitle title="Review your experience" description="Thank you for your feedback." />
        <p role="status" className="p-5 text-sm font-medium text-emerald-800 sm:p-6">
          You’ve already submitted a review for this booking.
        </p>
      </Panel>
    );
  }

  return (
    <Panel className="max-w-3xl">
      <SectionTitle
        title="Review your experience"
        description="Share feedback for this completed and paid booking."
      />
      {review.isSuccess ? (
        <p role="status" className="p-5 text-sm font-medium text-emerald-800 sm:p-6">
          Your review has been submitted. Thank you.
        </p>
      ) : (
        <form
          className="space-y-5 p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (rating < 1 || rating > 5) {
              setRatingError("Choose a rating from 1 to 5 stars.");
              return;
            }
            setRatingError("");
            review.mutate();
          }}
        >
          <fieldset>
            <legend className="text-sm font-medium text-[#34473c]">Your rating</legend>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <label key={value} className="group cursor-pointer rounded-md p-1">
                  <input
                    className="peer sr-only"
                    type="radio"
                    name={`booking-rating-${booking.id}`}
                    value={value}
                    checked={rating === value}
                    onChange={() => {
                      setRating(value);
                      setRatingError("");
                    }}
                    aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                    aria-invalid={Boolean(ratingError)}
                    aria-describedby={ratingError ? `rating-error-${booking.id}` : undefined}
                    disabled={review.isPending}
                  />
                  <span className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-[#9aa49d] transition-colors group-hover:text-[#b47c16] peer-checked:text-[#b47c16] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#387457]">
                    <Star
                      aria-hidden="true"
                      className="size-6"
                      fill={rating >= value ? "currentColor" : "none"}
                    />
                  </span>
                </label>
              ))}
            </div>
            {ratingError && (
              <p id={`rating-error-${booking.id}`} className="mt-1 text-xs text-rose-700">
                {ratingError}
              </p>
            )}
          </fieldset>
          <label
            htmlFor={`review-feedback-${booking.id}`}
            className="block space-y-2 text-sm font-medium text-[#34473c]"
          >
            Your feedback
            <Textarea
              id={`review-feedback-${booking.id}`}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              placeholder="What went well? What could be better?"
              minLength={1}
              maxLength={2000}
              required
              disabled={review.isPending}
              aria-describedby={`feedback-count-${booking.id}`}
            />
            <span
              id={`feedback-count-${booking.id}`}
              className="block text-xs font-normal text-muted-foreground"
            >
              {feedback.length} of 2,000 characters
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-relaxed text-[#526359]">
            <input
              type="checkbox"
              checked={publishConsent}
              onChange={(event) => setPublishConsent(event.target.checked)}
              disabled={review.isPending}
              className="mt-1 size-4 rounded border-[#b8c2ba] accent-[#214d3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#387457]"
            />
            <span>
              I give permission for this review to be considered for public display. It will remain
              private unless approved.
            </span>
          </label>
          {review.isError && (
            <p role="alert" className="text-sm text-rose-700">
              {review.error.message || "Couldn’t submit your review. Please try again."}
            </p>
          )}
          <Button type="submit" loading={review.isPending} disabled={!feedback.trim()}>
            Submit review
          </Button>
        </form>
      )}
    </Panel>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium wrap-anywhere text-[#34473c]">{value}</dd>
    </div>
  );
}

export function CustomerPayments() {
  const account = useDashboardAccount();
  const summary = useQuery({
    queryKey: ["analytics", account.user.id, account.role, "payments"],
    queryFn: ({ signal }) => getPaymentSummary(account, signal),
    retry: false,
    gcTime: 0,
  });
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
  const payments = useQuery({
    queryKey: ["customer-payments", account.user.id, term, page],
    queryFn: ({ signal }) => getCustomerPayments({ page, pageSize, q: term || undefined, signal }),
    retry: false,
  });
  const [balancePage, setBalancePage] = useState(1);
  const outstanding = useQuery({
    queryKey: ["customer-awaiting-payment", account.user.id, balancePage],
    queryFn: ({ signal }) =>
      getCustomerBookings({ page: balancePage, pageSize: 10, awaitingPayment: true, signal }),
    retry: false,
  });
  return (
    <div>
      <PageHeading
        eyebrow="Customer workspace"
        title="Payment history"
        description="Review your payment attempts and bookings awaiting payment."
      />
      {summary.isError ? (
        <RetryPanel error={summary.error} retry={() => void summary.refetch()} />
      ) : summary.isPending ? (
        <Skeleton className="mb-5 h-40" role="status" aria-label="Loading payment totals" />
      ) : (
        <div className="mb-5 grid gap-4 sm:grid-cols-2">
          <MetricCard
            label="Total paid"
            value={summary.data.grossReceivedMinor}
            note={formatMinor(summary.data.refundedMinor) + " refunded · All time"}
            icon={CircleDollarSign}
          />
          <MetricCard
            label="Awaiting payment"
            value={summary.data.outstandingMinor}
            note={
              summary.data.outstandingCount +
              (summary.data.outstandingCount === 1 ? " unpaid booking" : " unpaid bookings")
            }
            icon={CreditCard}
          />
        </div>
      )}
      {outstanding.isError ? (
        <RetryPanel error={outstanding.error} retry={() => void outstanding.refetch()} />
      ) : (
        (outstanding.data?.data.length ?? 0) > 0 && (
          <Panel className="mb-5">
            <SectionTitle
              title="Outstanding balances"
              description="Each balance reflects the original booking total."
            />
            <ul className="divide-y px-5 sm:px-6">
              {outstanding.data?.data.map((booking) => (
                <li
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div>
                    <Link
                      href={`${root}/bookings/${encodeURIComponent(booking.id)}`}
                      className="font-semibold text-forest hover:underline"
                    >
                      {booking.snapshot.name}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {booking.reference} · {formatDate(booking.eventDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">
                      {formatPrice(booking.snapshot.totalMinor)}
                    </span>
                    <PaymentAction key={`${booking.id}:${booking.version}`} booking={booking} />
                  </div>
                </li>
              ))}
            </ul>
            <Pager
              page={balancePage}
              totalPages={outstanding.data?.meta.totalPages ?? 0}
              onPage={setBalancePage}
            />
          </Panel>
        )
      )}
      <Panel>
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
              placeholder="Search reference or booking"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-10"
            />
          </label>
        </div>
        {payments.isPending ? (
          <div role="status" aria-label="Loading payments" className="space-y-3 p-5">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : payments.isError ? (
          <div className="p-5">
            <RetryPanel error={payments.error} retry={() => void payments.refetch()} />
          </div>
        ) : payments.data.data.length ? (
          <>
            <Table label="Payment transactions" className="min-w-[42rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Booking</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.data.data.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-semibold">
                      <PaymentDetails payment={payment} role="customer" />
                      {payment.providerReference && (
                        <span className="block text-xs font-normal">
                          {payment.providerReference}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`${root}/bookings/${encodeURIComponent(payment.bookingId)}`}
                        className="text-forest hover:underline"
                      >
                        {payment.bookingReference ?? "View booking"}
                      </Link>
                    </TableCell>
                    <TableCell>{payment.method ?? "Online"}</TableCell>
                    <TableCell>{formatPrice(payment.amountMinor)}</TableCell>
                    <TableCell>
                      <StatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell>{paymentDate(payment.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pager page={page} totalPages={payments.data.meta.totalPages} onPage={setPage} />
          </>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={CreditCard}
              title={term ? "No matching payments" : "No payments yet"}
              description={
                term
                  ? "Try another payment or booking reference."
                  : "Your payment attempts will appear here when checkout is available."
              }
            />
          </div>
        )}
      </Panel>
    </div>
  );
}

const profileSchema = {
  name: (value: string) => value.trim().length >= 2 && value.trim().length <= 80,
  phone: (value: string) => value.trim().length <= 32,
  address: (value: string) => value.trim().length <= 500,
};

export function CustomerProfile() {
  const account = useDashboardAccount();
  const profileQuery = useQuery({
    queryKey: ["customer-profile", account.user.id],
    queryFn: ({ signal }) => getCustomerProfile(signal),
    retry: false,
  });
  if (profileQuery.isPending)
    return (
      <div role="status" aria-label="Loading profile" className="space-y-4">
        <Skeleton className="h-16 w-64" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  if (profileQuery.isError)
    return <RetryPanel error={profileQuery.error} retry={() => void profileQuery.refetch()} />;
  return (
    <>
      <ProfileEditor key={profileQuery.data.user.id} profile={profileQuery.data} />
      <EmailSettings />
    </>
  );
}

function ProfileEditor({ profile }: { profile: CustomerProfile }) {
  const account = useDashboardAccount();
  const { refetch } = useViewer();
  const queries = useQueryClient();
  const [name, setName] = useState(profile.user.name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [photo, setPhoto] = useState<File | null>();
  const save = useMutation({
    mutationFn: async () => {
      const imageId = photo ? (await uploadImage(photo, "avatar")).id : photo;
      return updateCustomerProfile(profile.version, { name, phone, address, imageId });
    },
    onSuccess: (updated) => {
      setPhoto(undefined);
      queries.setQueryData(["customer-profile", account.user.id], updated);
      void queries.invalidateQueries({ queryKey: ["dashboard", account.user.id] });
      void refetch();
      toast.success("Your profile has been updated.");
    },
    onError: (error: Error) => toast.error(error.message || "Couldn’t save your profile."),
  });
  const errors = useMemo(
    () => ({
      name: !profileSchema.name(name) ? "Name must be between 2 and 80 characters." : "",
      phone: !profileSchema.phone(phone) ? "Use 32 characters or fewer." : "",
      address: !profileSchema.address(address) ? "Use 500 characters or fewer." : "",
    }),
    [name, phone, address],
  );
  const invalid = Object.values(errors).some(Boolean);
  return (
    <div>
      <PageHeading
        eyebrow="Customer workspace"
        title="Your profile"
        description="Keep your contact details current for event updates."
      />
      <Panel className="max-w-3xl">
        <SectionTitle
          title="Personal information"
          description="Your email address is managed through your verified sign-in identity."
        />
        <form
          className="space-y-5 p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (!invalid && !save.isPending) save.mutate();
          }}
        >
          <PhotoPicker
            key={profile.version}
            label="Profile photo"
            avatar
            current={profile.user.image}
            disabled={save.isPending}
            onChange={setPhoto}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium text-[#34473c]">
              Full name
              <Input
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "profile-name-error" : undefined}
              />
              {errors.name && (
                <span id="profile-name-error" className="block text-xs text-rose-700">
                  {errors.name}
                </span>
              )}
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c]">
              Email address
              <Input
                type="email"
                autoComplete="email"
                value={profile.user.email}
                readOnly
                aria-readonly="true"
                className="bg-[#f7f8f6]"
              />
              <span className="block text-xs font-normal text-muted-foreground">
                Email changes require identity verification.
              </span>
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c]">
              Phone number
              <Input
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "profile-phone-error" : undefined}
              />
              {errors.phone && (
                <span id="profile-phone-error" className="block text-xs text-rose-700">
                  {errors.phone}
                </span>
              )}
            </label>
            <label className="space-y-2 text-sm font-medium text-[#34473c] sm:col-span-2">
              Address
              <textarea
                autoComplete="street-address"
                rows={3}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? "profile-address-error" : undefined}
                className="w-full rounded-xl border border-input bg-white px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {errors.address && (
                <span id="profile-address-error" className="block text-xs text-rose-700">
                  {errors.address}
                </span>
              )}
            </label>
          </div>
          {save.isError && (
            <p role="alert" className="text-sm text-rose-700">
              {save.error.message || "Couldn’t save your profile."}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-[#edf0eb] pt-5">
            <Button type="submit" loading={save.isPending} disabled={invalid}>
              {save.isPending && photo ? "Uploading and saving…" : "Save profile"}
            </Button>
            {save.isSuccess && (
              <p role="status" className="text-sm text-emerald-800">
                Changes saved.
              </p>
            )}
          </div>
        </form>
      </Panel>
    </div>
  );
}
