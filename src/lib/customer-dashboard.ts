import { z } from "zod";
import { dashboardRequest } from "./dashboard-account";
import { bookingResultSchema, type BookingResult } from "./booking";

const menuItem = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  foodCategory: z.string().optional(),
  image: z.string().nullable().optional(),
});
const timelineEntry = z.object({
  from: z.string().nullable().optional(),
  to: z.string().optional(),
  status: z.string().optional(),
  at: z.string().optional(),
  timestamp: z.string().optional(),
});
const attempt = z.object({
  id: z.string(),
  bookingId: z.string(),
  reference: z.string().optional(),
  bookingReference: z.string().optional(),
  providerReference: z.string().nullable().optional(),
  merchantTransactionId: z.string().optional(),
  amountMinor: z.int().nonnegative(),
  currency: z.literal("BDT").optional(),
  status: z.string(),
  reason: z.string().nullable().optional(),
  method: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  verifiedAt: z.string().nullable().optional(),
  refundedAt: z.string().nullable().optional(),
});
const booking = bookingResultSchema.extend({
  reviewSubmitted: z.boolean().optional(),
  customerId: z.string().optional(),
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
      specialRequirements: z.string().optional(),
    })
    .optional(),
  snapshot: bookingResultSchema.shape.snapshot.extend({
    businessName: z.string().optional(),
    menu: z.array(menuItem).optional(),
  }),
  progress: z.array(timelineEntry).optional(),
  history: z.array(timelineEntry).optional(),
  payments: z.array(attempt).optional(),
});
export type CustomerBooking = z.infer<typeof booking>;
export type CustomerPayment = z.infer<typeof attempt>;

const pageMeta = z.object({
  page: z.int().positive(),
  pageSize: z.int().positive(),
  total: z.int().nonnegative(),
  totalPages: z.int().nonnegative(),
});
const bookingPage = z.object({ data: z.array(booking), meta: pageMeta });
const paymentPage = z.object({ data: z.array(attempt), meta: pageMeta });

const profile = z.object({
  user: z.object({
    id: z.string().min(1),
    name: z.string(),
    email: z.string(),
    image: z.string().nullish(),
  }),
  role: z.literal("Customer"),
  active: z.literal(true),
  version: z.int().positive(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
});
export type CustomerProfile = z.infer<typeof profile>;

export class CustomerDashboardError extends Error {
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
    throw new CustomerDashboardError("Your session expired. Sign in and try again.", 401);
  }
  if (result.status === "disabled") {
    throw new CustomerDashboardError("This account is unavailable.", 403);
  }
  if (!result.response.ok) {
    let message = "We couldn’t load your dashboard data. Try again.";
    try {
      const body: unknown = await result.response.json();
      const parsed = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
      if (parsed.success) message = parsed.data.error.message;
    } catch {
      // Keep the safe, actionable message when the API does not return JSON.
    }
    throw new CustomerDashboardError(message, result.response.status);
  }
  return result.response;
}

function query(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return search.toString();
}

export async function getCustomerBookings(
  options: {
    page?: number;
    pageSize?: number;
    q?: string;
    bookingStatus?: string;
    paymentStatus?: string;
    awaitingPayment?: boolean;
    signal?: AbortSignal;
  } = {},
) {
  const { signal, q, ...filters } = options;
  const params = query({ ...filters, search: q });
  const response = await responseFor("/bookings" + (params ? "?" + params : ""), {
    signal,
  });
  return bookingPage.parse(await response.json());
}

export async function getCustomerBooking(id: string, signal?: AbortSignal) {
  const response = await responseFor("/bookings/" + encodeURIComponent(id), { signal });
  return z.object({ data: booking }).parse(await response.json()).data;
}

export async function getCustomerPayments(
  options: {
    page?: number;
    pageSize?: number;
    q?: string;
    bookingId?: string;
    status?: string;
    signal?: AbortSignal;
  } = {},
) {
  const { signal, q, ...filters } = options;
  const params = query({ ...filters, search: q });
  const response = await responseFor("/payments" + (params ? "?" + params : ""), {
    signal,
  });
  return paymentPage.parse(await response.json());
}

export async function getCustomerPaymentByTransactionId(
  transactionId: string,
  signal?: AbortSignal,
) {
  if (!/^[\da-fA-F]{24}$/.test(transactionId)) return null;
  const response = await getCustomerPayments({ page: 1, pageSize: 50, q: transactionId, signal });
  return (
    response.data.find(
      (payment) =>
        payment.reference === transactionId || payment.merchantTransactionId === transactionId,
    ) ?? null
  );
}

export async function getCustomerProfile(signal?: AbortSignal) {
  const response = await responseFor("/me", { signal });
  return profile.parse(z.object({ data: profile }).parse(await response.json()).data);
}

export async function updateCustomerProfile(
  version: number,
  fields: { name: string; phone: string; address: string; imageId?: string | null },
) {
  const response = await responseFor("/me", {
    method: "PATCH",
    version,
    body: {
      name: fields.name.trim(),
      phone: fields.phone.trim(),
      address: fields.address.trim(),
      imageId: fields.imageId,
    },
  });
  return profile.parse(z.object({ data: profile }).parse(await response.json()).data);
}

const reviewInputSchema = z.object({
  rating: z.int().min(1).max(5),
  feedback: z.string().trim().min(1).max(2000),
  publishConsent: z.boolean(),
});

export async function submitCustomerReview(
  bookingId: string,
  input: z.input<typeof reviewInputSchema>,
) {
  const parsed = reviewInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new CustomerDashboardError(
      parsed.error.issues[0]?.message ?? "Check your review and try again.",
      422,
    );
  }
  await responseFor("/bookings/" + encodeURIComponent(bookingId) + "/reviews", {
    method: "POST",
    body: parsed.data,
  });
}

export async function createCustomerCheckout(bookingId: string, idempotencyKey: string) {
  let response: Response;
  try {
    response = await responseFor("/bookings/" + encodeURIComponent(bookingId) + "/checkout", {
      method: "POST",
      idempotencyKey,
      body: {},
    });
  } catch (error) {
    if (error instanceof CustomerDashboardError && error.status === 404) {
      throw new CustomerDashboardError(
        "Online checkout is not available yet. No payment was started.",
        404,
      );
    }
    throw error;
  }
  const result = z
    .object({ data: z.object({ checkoutUrl: z.string().url().optional() }) })
    .parse(await response.json()).data;
  if (!result.checkoutUrl) return null;
  const url = new URL(result.checkoutUrl);
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !["sandbox.sslcommerz.com", "securepay.sslcommerz.com"].includes(url.hostname)
  ) {
    throw new CustomerDashboardError("The payment provider returned an unsafe checkout link.");
  }
  return url.href;
}

export function hasOutstandingBalance(booking: CustomerBooking) {
  return (
    ["Awaiting Payment", "Confirmed", "Completed"].includes(booking.bookingStatus) &&
    ["Pending", "Failed"].includes(booking.paymentStatus)
  );
}

export function canCustomerPay(booking: CustomerBooking) {
  return (
    hasOutstandingBalance(booking) &&
    booking.canPay &&
    !booking.activeAttemptId &&
    !booking.reconciliationRequired &&
    booking.actions.includes(booking.paymentStatus === "Failed" ? "retry" : "checkout")
  );
}

export type BookingActionResult = BookingResult;
