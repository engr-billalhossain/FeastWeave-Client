import { z } from "zod";
import { viewerSchema } from "./auth";
import { bookingResultSchema } from "./booking";
import { dashboardRequest, type DashboardAccount } from "./dashboard-account";

const day = z.union([z.literal(""), z.iso.date()]);
export const periodSchema = z
  .object({ dateFrom: day, dateTo: day })
  .refine(({ dateFrom, dateTo }) => !dateFrom || !dateTo || dateFrom <= dateTo, {
    path: ["dateTo"],
    message: "Choose an end date on or after the start date.",
  });
export type Period = z.infer<typeof periodSchema>;
export const allTime: Period = { dateFrom: "", dateTo: "" };

const count = z.int().nonnegative();
const minor = z.string().regex(/^\d+$/);
const receipts = z.object({
  grossReceivedMinor: minor,
  refundedMinor: minor,
  netMinor: z.string().regex(/^-?\d+$/),
  successfulCount: count,
});
const summary = receipts.extend({
  scope: viewerSchema.shape.role,
  userId: z.string().min(1),
  timeZone: z.literal("Asia/Dhaka"),
  currency: z.literal("BDT"),
  dateFrom: z.iso.date().nullable(),
  dateTo: z.iso.date().nullable(),
  outstandingMinor: minor,
  outstandingCount: count,
});
const booking = bookingResultSchema
  .pick({ id: true, reference: true, eventDate: true, bookingStatus: true, paymentStatus: true })
  .extend({ packageName: z.string() });
const ranking = z.array(z.object({ id: z.string(), name: z.string(), count }));
const common = summary.extend({
  bookingCount: count,
  // Older reports predate the separate payment stage. Keep all other counts required.
  statusCounts: z.preprocess(
    (counts) =>
      counts && typeof counts === "object" ? { "Awaiting Payment": 0, ...counts } : counts,
    z.record(booking.shape.bookingStatus, count),
  ),
  monthly: z.array(
    receipts.extend({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), bookingCount: count }),
  ),
  recent: z.array(booking),
});
const business = common.extend({ packageCount: count, popularPackages: ranking });
const overview = z.discriminatedUnion("scope", [
  common.extend({ scope: z.literal("Customer"), nextEvent: booking.nullable() }),
  business.extend({ scope: z.literal("Manager") }),
  business.extend({
    scope: z.literal("Admin"),
    customerCount: count,
    managerCount: count,
    byManager: ranking,
  }),
]);
export type Overview = z.infer<typeof overview>;
export type Ranking = z.infer<typeof ranking>;

export class AnalyticsError extends Error {}

async function report<T extends z.infer<typeof summary>>(
  endpoint: string,
  schema: z.ZodType<T>,
  account: DashboardAccount,
  { dateFrom, dateTo }: Period,
  signal: AbortSignal,
) {
  const params = new URLSearchParams();
  if (dateFrom) params.set("dateFrom", dateFrom);
  if (dateTo) params.set("dateTo", dateTo);
  const result = await dashboardRequest(endpoint + (params.size ? "?" + params : ""), { signal });
  if (result.status === "guest") throw new AnalyticsError("Your session expired. Sign in again.");
  if (result.status === "disabled") throw new AnalyticsError("This account is unavailable.");
  if (result.response.status === 422) throw new AnalyticsError("Check your reporting dates.");
  if (!result.response.ok) throw new AnalyticsError("Couldn’t load this report. Try again.");
  const { data } = z.object({ data: schema }).parse(await result.response.json());
  if (
    data.scope !== account.role ||
    data.userId !== account.user.id ||
    data.dateFrom !== (dateFrom || null) ||
    data.dateTo !== (dateTo || null)
  )
    throw new AnalyticsError("The report doesn’t match this workspace or period. Try again.");
  return data;
}

export function getOverview(account: DashboardAccount, period: Period, signal: AbortSignal) {
  return report("/analytics/overview", overview, account, period, signal);
}

export function getPaymentSummary(account: DashboardAccount, signal: AbortSignal) {
  return report("/analytics/payments", summary, account, allTime, signal);
}

const digits = new Intl.NumberFormat("en-BD");

// Aggregates may exceed the safe integer range. Only chart geometry uses floats.
export function formatMinor(value: string) {
  const minor = BigInt(value);
  const absolute = minor < 0n ? -minor : minor;
  const fraction = absolute % 100n;
  return `${minor < 0n ? "−" : ""}BDT ${digits.format(absolute / 100n)}${fraction ? "." + fraction.toString().padStart(2, "0") : ""}`;
}

export function reportDate(day: string, monthOnly = false) {
  return new Intl.DateTimeFormat("en-GB", {
    day: monthOnly ? undefined : "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(new Date(day + (monthOnly ? "-01" : "") + "T00:00:00Z"));
}
