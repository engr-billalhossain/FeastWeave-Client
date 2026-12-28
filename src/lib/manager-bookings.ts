import { z } from "zod";
import { bookingResultSchema } from "./booking";
import { dashboardRequest } from "./dashboard-account";

const timelineEntrySchema = z.object({
  from: z.string().nullable().optional(),
  to: z.string().optional(),
  status: z.string().optional(),
  at: z.string().optional(),
  timestamp: z.string().optional(),
});

const customerSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    displayName: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
  })
  .optional();

const menuItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  foodCategory: z.string().optional(),
  image: z.string().nullable().optional(),
});

const managerBookingSchema = bookingResultSchema.extend({
  customerId: z.string().optional(),
  customerName: z.string().optional(),
  customerEmail: z.string().optional(),
  customerPhone: z.string().optional(),
  customer: customerSchema,
  eventType: z.string().optional(),
  contact: z.string().optional(),
  specialRequirements: z.string().optional(),
  createdAt: z.string().optional(),
  event: z
    .object({
      eventType: z.string().optional(),
      eventDate: z.iso.date().optional(),
      guestCount: z.int().positive().optional(),
      venue: z.string().optional(),
      contact: z.string().optional(),
      customerName: z.string().optional(),
      specialRequirements: z.string().optional(),
    })
    .optional(),
  snapshot: bookingResultSchema.shape.snapshot.extend({
    businessName: z.string().optional(),
    description: z.string().optional(),
    categoryName: z.string().optional(),
    packageVersion: z.int().positive().optional(),
    minGuests: z.int().positive().optional(),
    additionalInfo: z.string().optional(),
    images: z.array(z.string()).optional(),
    menu: z.array(menuItemSchema).optional(),
  }),
  progress: z.array(timelineEntrySchema).optional(),
  history: z.array(timelineEntrySchema).optional(),
});

export type ManagerBooking = z.infer<typeof managerBookingSchema>;

const managerPaymentSchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  reference: z.string().optional(),
  merchantTransactionId: z.string().optional(),
  providerReference: z.string().nullable().optional(),
  reason: z.string().nullish(),
  amountMinor: z.int().nonnegative(),
  currency: z.literal("BDT"),
  status: z.string(),
  method: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  verifiedAt: z.string().nullable().optional(),
  refundedAt: z.string().nullable().optional(),
  bookingReference: z.string().optional(),
  customerName: z.string().optional(),
  packageName: z.string().optional(),
  eventDate: z.iso.date().optional(),
});
export type ManagerPayment = z.infer<typeof managerPaymentSchema>;

const managerPaymentSummarySchema = z.object({
  grossReceivedMinor: z.string().regex(/^\d+$/),
  refundedMinor: z.string().regex(/^\d+$/),
  successfulCount: z.int().nonnegative(),
  outstandingMinor: z.string().regex(/^\d+$/),
  outstandingCount: z.int().nonnegative(),
});
export type ManagerPaymentSummary = z.infer<typeof managerPaymentSummarySchema>;

const pageSchema = z.object({
  data: z.array(managerBookingSchema),
  meta: z.object({
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
    totalPages: z.int().nonnegative(),
  }),
});

export class ManagerBookingsError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

async function responseFor(path: string, options: Parameters<typeof dashboardRequest>[1] = {}) {
  const result = await dashboardRequest(path, options);
  if (result.status === "guest") {
    throw new ManagerBookingsError("Your session expired. Sign in and try again.", 401);
  }
  if (result.status === "disabled") {
    throw new ManagerBookingsError("This account is unavailable.", 403);
  }
  if (!result.response.ok) {
    const status = result.response.status;
    if (status === 412) {
      throw new ManagerBookingsError(
        "This booking changed elsewhere. Refresh the list and review its latest status.",
        status,
      );
    }
    if (status === 409) {
      throw new ManagerBookingsError(
        "That status change is no longer valid. Refresh the booking before trying again.",
        status,
      );
    }
    if (status === 404) {
      throw new ManagerBookingsError(
        "This booking is no longer available in your workspace.",
        status,
      );
    }
    let message = "We couldn’t complete that booking action. Please try again.";
    try {
      const body: unknown = await result.response.json();
      const parsed = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
      if (parsed.success && [400, 422].includes(status)) message = parsed.data.error.message;
    } catch {
      // Keep the actionable fallback when the API does not return JSON.
    }
    throw new ManagerBookingsError(message, status);
  }
  return result.response;
}

function bookingsPath(options: {
  view?: "requests" | "events" | "calendar";
  month?: string;
  page: number;
  pageSize: number;
  search?: string;
  bookingStatus?: string;
  awaitingPayment?: boolean;
}) {
  const params = new URLSearchParams({
    ...(options.view && { view: options.view }),
    page: String(options.page),
    pageSize: String(options.pageSize),
  });
  if (options.view === "calendar" && options.month) {
    const first = options.month + "-01";
    const last = new Date(first + "T00:00:00Z");
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    params.set("from", first);
    params.set("to", last.toISOString().slice(0, 10));
  }
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.bookingStatus) params.set("bookingStatus", options.bookingStatus);
  if (options.awaitingPayment) params.set("awaitingPayment", "true");
  return "/bookings?" + params;
}

export async function listManagerBookings(options: {
  view?: "requests" | "events" | "calendar";
  month?: string;
  page?: number;
  pageSize?: number;
  search?: string;
  bookingStatus?: string;
  awaitingPayment?: boolean;
  signal?: AbortSignal;
}) {
  const response = await responseFor(
    bookingsPath({
      view: options.view,
      month: options.month,
      page: options.page ?? 1,
      pageSize: options.pageSize ?? 10,
      search: options.search,
      bookingStatus: options.bookingStatus,
      awaitingPayment: options.awaitingPayment,
    }),
    { signal: options.signal },
  );
  return pageSchema.parse(await response.json());
}

export async function getManagerBooking(id: string, signal?: AbortSignal) {
  const response = await responseFor("/bookings/" + encodeURIComponent(id), { signal });
  return z.object({ data: managerBookingSchema }).parse(await response.json()).data;
}

export async function listManagerPayments(options: {
  page?: number;
  pageSize?: number;
  search?: string;
  signal?: AbortSignal;
}) {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    pageSize: String(options.pageSize ?? 10),
  });
  if (options.search?.trim()) params.set("search", options.search.trim());
  const response = await responseFor("/payments?" + params, { signal: options.signal });
  return z
    .object({
      data: z.array(managerPaymentSchema),
      meta: pageSchema.shape.meta,
    })
    .parse(await response.json());
}

export async function getManagerPaymentSummary(signal?: AbortSignal) {
  const response = await responseFor("/payments/summary", { signal });
  return managerPaymentSummarySchema.parse(
    z.object({ data: managerPaymentSummarySchema }).parse(await response.json()).data,
  );
}

export async function decideManagerBooking(
  booking: Pick<ManagerBooking, "id" | "version" | "bookingStatus" | "paymentStatus">,
  decision: "accept" | "reject",
) {
  if (booking.bookingStatus !== "Pending") {
    throw new ManagerBookingsError("Only pending requests can be accepted or rejected.", 409);
  }
  const response = await responseFor("/bookings/" + encodeURIComponent(booking.id) + "/decision", {
    method: "POST",
    version: booking.version,
    body: { decision },
  });
  const updated = z.object({ data: managerBookingSchema }).parse(await response.json()).data;
  const expectedStatus = decision === "accept" ? "Awaiting Payment" : "Rejected";
  if (
    updated.bookingStatus !== expectedStatus ||
    updated.paymentStatus !== booking.paymentStatus ||
    updated.version <= booking.version
  ) {
    throw new ManagerBookingsError("The booking decision returned an unexpected status.", 500);
  }
  return updated;
}

const nextStage: Partial<Record<string, "Preparation" | "In Progress" | "Completed">> = {
  Confirmed: "Preparation",
  Preparation: "In Progress",
  "In Progress": "Completed",
};

export async function advanceManagerBooking(
  booking: Pick<ManagerBooking, "id" | "version" | "bookingStatus" | "paymentStatus">,
) {
  const nextStatus = nextStage[booking.bookingStatus];
  if (!nextStatus) {
    throw new ManagerBookingsError("This event cannot move to another status.", 409);
  }
  const response = await responseFor("/bookings/" + encodeURIComponent(booking.id) + "/progress", {
    method: "POST",
    version: booking.version,
    body: { nextStatus },
  });
  const updated = z.object({ data: managerBookingSchema }).parse(await response.json()).data;
  if (
    updated.bookingStatus !== nextStatus ||
    updated.paymentStatus !== booking.paymentStatus ||
    updated.version <= booking.version
  ) {
    throw new ManagerBookingsError("The booking update returned an unexpected status.", 500);
  }
  return updated;
}

export function managerNextStatus(status: string) {
  return nextStage[status];
}

export function isPaymentEligible(booking: Pick<ManagerBooking, "bookingStatus" | "canPay">) {
  return (
    booking.canPay && ["Awaiting Payment", "Confirmed", "Completed"].includes(booking.bookingStatus)
  );
}
