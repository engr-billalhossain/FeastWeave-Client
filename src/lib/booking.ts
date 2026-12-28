"use client";

import { z } from "zod";

import { authPath } from "./auth";
import { isValidPackageId, type PackageDetails } from "./catalogue";
import { dashboardRequest } from "./dashboard-account";
import type { Role } from "./navigation-session";

// The customer workspace owns P08. The detail page only decides whether a
// package may enter it, and keeps that package through any sign-in detour.
export function bookingPath(packageId: string) {
  return isValidPackageId(packageId) ? "/book/" + packageId : null;
}

export function bookingHref(packageId: string, role?: Role | null) {
  const path = bookingPath(packageId);
  if (!path) return null;
  if (role && role !== "Customer") return null;
  return role ? path : authPath("/login", path);
}

const dhaka = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Event dates are local days, not instants. Compare YYYY-MM-DD strings so a
// late-night request cannot book the wrong Dhaka day through UTC drift.
export function dhakaToday(now = new Date()) {
  return dhaka.format(now);
}

export const eventTypes = [
  "Wedding",
  "Corporate",
  "Birthday",
  "Outdoor",
  "Family",
  "Other",
] as const;
export type EventType = (typeof eventTypes)[number];

export function bookingSchema(offer: Pick<PackageDetails, "minGuests" | "unitPriceMinor">) {
  return z
    .object({
      eventType: z
        .string()
        .min(1, "Choose an event type.")
        .refine((value) => eventTypes.includes(value as EventType), "Choose an event type."),
      eventDate: z.iso
        .date()
        .refine((value) => value > dhakaToday(), "Choose a date after today in Dhaka."),
      guestCount: z
        .string()
        .min(1, "Enter the guest count.")
        .refine((value) => /^\d+$/.test(value), "Enter a whole number of guests."),
      venue: z
        .string()
        .trim()
        .min(1, "Enter the event venue.")
        .max(500, "Use 500 characters or fewer."),
      contact: z
        .string()
        .trim()
        .regex(/^\+?[0-9][0-9 ()-]{5,30}[0-9]$/, "Enter a valid contact number.")
        .refine((value) => {
          const digits = value.replace(/\D/g, "").length;
          return digits >= 7 && digits <= 15;
        }, "Use 7 to 15 digits."),
      specialRequirements: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
    })
    .superRefine((values, context) => {
      const guests = Number(values.guestCount);
      if (!Number.isSafeInteger(guests) || guests > maxGuests(offer.unitPriceMinor)) {
        context.addIssue({
          code: "custom",
          path: ["guestCount"],
          message: "Choose a guest count that keeps the total at or below BDT 500,000.",
        });
      } else if (guests >= offer.minGuests && guests * offer.unitPriceMinor < 1000) {
        context.addIssue({
          code: "custom",
          path: ["guestCount"],
          message: "The minimum payment is BDT 10.",
        });
      } else if (guests < offer.minGuests) {
        context.addIssue({
          code: "custom",
          path: ["guestCount"],
          message: `This package needs at least ${offer.minGuests} guests.`,
        });
      }
    });
}

export type BookingFields = z.input<ReturnType<typeof bookingSchema>>;

export function maxGuests(unitPriceMinor: number) {
  return Math.floor(50_000_000 / unitPriceMinor);
}

export function estimateTotal(
  offer: Pick<PackageDetails, "minGuests" | "unitPriceMinor">,
  guests: string,
) {
  const count = Number(guests);
  const valid =
    Number.isSafeInteger(count) &&
    count >= offer.minGuests &&
    count * offer.unitPriceMinor >= 1000 &&
    count <= maxGuests(offer.unitPriceMinor);
  return { count, valid, total: valid ? count * offer.unitPriceMinor : 0 };
}

const statuses = [
  "Pending",
  "Awaiting Payment",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
] as const;
const paymentStatuses = ["Pending", "Failed", "Paid", "Refunded"] as const;

export const bookingResultSchema = z.object({
  id: z.string().min(1),
  reference: z.string().min(1),
  version: z.int().positive(),
  bookingStatus: z.enum(statuses),
  paymentStatus: z.enum(paymentStatuses),
  eventDate: z.iso.date(),
  guestCount: z.int().positive(),
  venue: z.string(),
  canPay: z.boolean(),
  activeAttemptId: z.string().nullish(),
  reconciliationRequired: z.boolean().optional(),
  actions: z.array(z.string()),
  snapshot: z.object({
    name: z.string(),
    packageVersion: z.int().positive(),
    currency: z.literal("BDT"),
    unitPriceMinor: z.int().positive(),
    totalMinor: z.int().positive(),
  }),
});
export type BookingResult = z.infer<typeof bookingResultSchema>;

const responseSchema = z.object({ data: bookingResultSchema });
const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
  }),
});

export class BookingRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

function requestError(status: number, body: unknown) {
  const parsed = errorSchema.safeParse(body);
  if (parsed.success) {
    return new BookingRequestError(
      status,
      parsed.data.error.code,
      parsed.data.error.message,
      parsed.data.error.fields ?? {},
    );
  }
  if (status === 401) {
    return new BookingRequestError(
      401,
      "UNAUTHORIZED",
      "Your session expired. Sign in and try again.",
    );
  }
  if (status === 403) {
    return new BookingRequestError(
      403,
      "FORBIDDEN",
      "You do not have permission to book this package.",
    );
  }
  return new BookingRequestError(
    status,
    "BOOKING_UNAVAILABLE",
    "We couldn’t send your request. Try again.",
  );
}

async function readBody(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function result(response: Response) {
  if (!response.ok) throw requestError(response.status, await readBody(response));
  const parsed = responseSchema.safeParse(await readBody(response));
  if (!parsed.success) {
    throw new BookingRequestError(
      500,
      "INVALID_RESPONSE",
      "We couldn’t confirm your booking. Try again.",
    );
  }
  return parsed.data.data;
}

async function access(result: Awaited<ReturnType<typeof dashboardRequest>>) {
  if (result.status === "guest") {
    throw new BookingRequestError(
      401,
      "UNAUTHORIZED",
      "Your session expired. Sign in and try again.",
    );
  }
  if (result.status === "disabled") {
    throw new BookingRequestError(403, "ACCOUNT_UNAVAILABLE", "This account is unavailable.");
  }
  return result.response;
}

// The key belongs to one form attempt. Reusing it after a network failure
// replays the original booking instead of creating a second request.
export function submitBooking(
  offer: PackageDetails,
  fields: BookingFields,
  idempotencyKey: string,
) {
  return dashboardRequest("/bookings", {
    method: "POST",
    idempotencyKey,
    body: {
      packageId: offer.id,
      packageVersion: offer.version,
      eventType: fields.eventType,
      eventDate: fields.eventDate,
      guestCount: Number(fields.guestCount),
      venue: fields.venue.trim(),
      contact: fields.contact.trim(),
      specialRequirements: fields.specialRequirements.trim(),
    },
  })
    .then(access)
    .then(result);
}

export function cancelBooking(bookingId: string, version: number) {
  return dashboardRequest("/bookings/" + encodeURIComponent(bookingId) + "/cancel", {
    method: "POST",
    version,
    body: {},
  })
    .then(access)
    .then(result);
}
