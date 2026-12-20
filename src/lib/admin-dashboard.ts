import { z } from "zod";
import { dashboardRequest, type DashboardRequest } from "./dashboard-account";

const pageMeta = z.object({
  page: z.int().positive(),
  pageSize: z.int().positive(),
  total: z.int().nonnegative(),
  totalPages: z.int().nonnegative(),
});
const user = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
});
const business = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    phone: z.string(),
    address: z.string(),
    authorized: z.boolean(),
  })
  .nullable();
export const adminUserSchema = z.object({
  id: z.string(),
  user: user.nullable(),
  role: z.enum(["Customer", "Manager", "Admin"]),
  active: z.boolean(),
  version: z.int().positive(),
  createdAt: z.string(),
  business,
  packageCount: z.int().nonnegative(),
  bookingCount: z.int().nonnegative(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;

const bookingSchema = z.object({
  id: z.string(),
  reference: z.string(),
  version: z.int().positive(),
  createdAt: z.string(),
  customerId: z.string(),
  customerName: z.string(),
  managerId: z.string(),
  businessId: z.string(),
  packageId: z.string(),
  eventType: z.string(),
  eventDate: z.string(),
  guestCount: z.int().positive(),
  venue: z.string(),
  contact: z.string(),
  specialRequirements: z.string(),
  snapshot: z.object({
    name: z.string(),
    businessName: z.string(),
    categoryName: z.string(),
    unitPriceMinor: z.int().positive(),
    totalMinor: z.int().positive(),
    menu: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        foodCategory: z.string(),
        imageId: z.string().nullable(),
      }),
    ),
  }),
  bookingStatus: z.string(),
  paymentStatus: z.string(),
  history: z.array(
    z.object({
      actorId: z.string(),
      from: z.string().nullable(),
      to: z.string(),
      at: z.string(),
    }),
  ),
  reconciliationRequired: z.boolean(),
});
export type AdminBooking = z.infer<typeof bookingSchema>;

const issueSchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  managerId: z.string().optional(),
  type: z.enum(["Customer report", "Suspicious activity"]),
  status: z.enum(["Open", "Investigating", "Resolved", "Dismissed"]),
  reason: z.string(),
  notes: z.string(),
  resolution: z.string().nullable(),
  version: z.int().positive(),
  createdAt: z.string(),
  updatedAt: z.string(),
  history: z.array(
    z.object({
      actorId: z.string(),
      status: z.enum(["Open", "Investigating", "Resolved", "Dismissed"]),
      note: z.string(),
      at: z.string(),
    }),
  ),
});
export type AdminIssue = z.infer<typeof issueSchema>;

const packageSchema = z.object({
  id: z.string(),
  managerId: z.string(),
  businessId: z.string(),
  categoryId: z.string(),
  name: z.string(),
  description: z.string().optional(),
  imageIds: z.array(z.string()).optional(),
  unitPriceMinor: z.int().positive(),
  currency: z.string().optional(),
  minGuests: z.int().positive(),
  menu: z.array(
    z.object({
      id: z.string().optional(),
      itemId: z.string().optional(),
      name: z.string(),
      description: z.string(),
      foodCategory: z.string(),
      imageId: z.string().nullable().optional(),
    }),
  ),
  additionalInfo: z.string().optional(),
  available: z.boolean(),
  visibility: z.enum(["Public", "Hidden"]),
  moderation: z.enum(["Allowed", "Blocked"]),
  featured: z.boolean().optional(),
  archivedAt: z.string().nullable().optional(),
  archived: z.boolean().optional(),
  version: z.int().positive(),
});
export type AdminPackage = z.infer<typeof packageSchema>;

const responseError = z.object({ error: z.object({ message: z.string() }) });

export class AdminDashboardError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

async function responseFor(path: string, options: DashboardRequest = {}) {
  const result = await dashboardRequest(path, options);
  if (result.status === "guest") {
    throw new AdminDashboardError("Your session expired. Sign in and try again.", 401);
  }
  if (result.status === "disabled") {
    throw new AdminDashboardError("This account is unavailable.", 403);
  }
  if (!result.response.ok) {
    const status = result.response.status;
    let message =
      status === 409
        ? "This change conflicts with current platform state. Refresh and review the latest record."
        : status === 412
          ? "This record changed elsewhere. Refresh and review the latest record."
          : "We couldn’t complete that admin action. Please try again.";
    try {
      const parsed = responseError.safeParse(await result.response.json());
      if (parsed.success && [400, 409, 422].includes(status)) message = parsed.data.error.message;
    } catch {
      // Keep the actionable message if the API did not return JSON.
    }
    throw new AdminDashboardError(message, status);
  }
  return result.response;
}

function params(values: Record<string, string | boolean | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.toString();
}

async function readData<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal) {
  const response = await responseFor(path, { signal });
  return z.object({ data: schema }).parse(await response.json()).data;
}

async function readPage<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal) {
  const response = await responseFor(path, { signal });
  return z.object({ data: z.array(schema), meta: pageMeta }).parse(await response.json());
}

export async function getAdminOverview(signal?: AbortSignal) {
  const analytics = z.object({
    scope: z.literal("Admin"),
    bookingCount: z.int().nonnegative(),
    customerCount: z.int().nonnegative(),
    managerCount: z.int().nonnegative(),
    packageCount: z.int().nonnegative(),
    grossReceivedMinor: z.string().regex(/^\d+$/),
    refundedMinor: z.string().regex(/^\d+$/),
    netMinor: z.string().regex(/^\d+$/),
    successfulCount: z.int().nonnegative(),
    outstandingCount: z.int().nonnegative(),
    outstandingMinor: z.string().regex(/^\d+$/),
    statusCounts: z.record(z.string(), z.int().nonnegative()),
    recent: z.array(
      z.object({
        id: z.string(),
        reference: z.string(),
        packageName: z.string(),
        eventDate: z.string(),
        bookingStatus: z.string(),
        paymentStatus: z.string(),
      }),
    ),
  });
  return readData("/analytics/overview", analytics, signal);
}

export async function listAdminUsers(options: {
  role?: AdminUser["role"];
  active?: boolean;
  search?: string;
  page?: number;
  signal?: AbortSignal;
}) {
  const query = params({
    role: options.role,
    active: options.active,
    search: options.search?.trim(),
    page: String(options.page ?? 1),
    pageSize: "10",
  });
  return readPage("/admin/users?" + query, adminUserSchema, options.signal);
}

export async function listAdminManagers(options: {
  active?: boolean;
  search?: string;
  page?: number;
  signal?: AbortSignal;
}) {
  const query = params({
    active: options.active,
    search: options.search?.trim(),
    page: String(options.page ?? 1),
    pageSize: "10",
  });
  return readPage("/admin/managers?" + query, adminUserSchema, options.signal);
}

export async function changeAdminUserRole(
  account: Pick<AdminUser, "id" | "version">,
  input: {
    role: AdminUser["role"];
    reason: string;
    business?: { name: string; description: string; phone: string; address: string };
  },
) {
  const response = await responseFor(
    "/admin/users/" + encodeURIComponent(account.id) + "/promotions",
    {
      method: "POST",
      version: account.version,
      body: input,
    },
  );
  return z
    .object({
      data: z.object({
        version: z.int().positive(),
        role: adminUserSchema.shape.role,
        active: z.boolean(),
      }),
    })
    .parse(await response.json()).data;
}

export async function changeManagerAccess(
  account: Pick<AdminUser, "id" | "version">,
  input: { active?: boolean; authorized?: boolean; reason: string },
) {
  const response = await responseFor(
    "/admin/managers/" + encodeURIComponent(account.id) + "/access",
    { method: "PATCH", version: account.version, body: input },
  );
  return z
    .object({ data: z.object({ version: z.int().positive(), active: z.boolean() }) })
    .parse(await response.json()).data;
}

export async function listAdminPackages(options: {
  search?: string;
  visibility?: AdminPackage["visibility"];
  managerId?: string;
  page?: number;
  signal?: AbortSignal;
}) {
  const query = params({
    q: options.search?.trim(),
    visibility: options.visibility,
    managerId: options.managerId,
    page: String(options.page ?? 1),
    pageSize: "10",
  });
  return readPage("/management/packages?" + query, packageSchema, options.signal);
}

export async function getAdminPackage(id: string, signal?: AbortSignal) {
  return readData("/management/packages/" + encodeURIComponent(id), packageSchema, signal);
}

export async function moderateAdminPackage(
  offer: Pick<AdminPackage, "id" | "version">,
  input: {
    visibility?: AdminPackage["visibility"];
    moderation?: AdminPackage["moderation"];
    archived?: true;
    reason: string;
  },
) {
  const response = await responseFor(
    "/admin/packages/" + encodeURIComponent(offer.id) + "/moderation",
    { method: "PATCH", version: offer.version, body: input },
  );
  return z
    .object({
      data: z.object({
        id: z.string(),
        version: z.int().positive(),
        visibility: packageSchema.shape.visibility,
        moderation: packageSchema.shape.moderation,
        archived: z.boolean(),
        available: z.boolean(),
      }),
    })
    .parse(await response.json()).data;
}

export async function listAdminBookings(options: {
  search?: string;
  managerId?: string;
  eventDate?: string;
  bookingStatus?: string;
  paymentStatus?: string;
  page?: number;
  signal?: AbortSignal;
}) {
  const query = params({
    search: options.search?.trim(),
    managerId: options.managerId,
    eventDate: options.eventDate,
    bookingStatus: options.bookingStatus,
    paymentStatus: options.paymentStatus,
    page: String(options.page ?? 1),
    pageSize: "10",
  });
  return readPage("/admin/bookings?" + query, bookingSchema, options.signal);
}

export async function listAdminIssues(options: {
  bookingId?: string;
  status?: AdminIssue["status"];
  signal?: AbortSignal;
}) {
  const query = params({
    bookingId: options.bookingId,
    status: options.status,
    page: "1",
    pageSize: "50",
  });
  return readPage("/admin/issues?" + query, issueSchema, options.signal);
}

export async function createAdminIssue(
  bookingId: string,
  input: { type: AdminIssue["type"]; reason: string },
) {
  const response = await responseFor(
    "/admin/bookings/" + encodeURIComponent(bookingId) + "/issues",
    { method: "POST", body: input },
  );
  return z.object({ data: issueSchema }).parse(await response.json()).data;
}

export async function updateAdminIssue(
  issue: Pick<AdminIssue, "id" | "version">,
  input: { status?: AdminIssue["status"]; notes?: string; resolution?: string | null },
) {
  const response = await responseFor("/admin/issues/" + encodeURIComponent(issue.id), {
    method: "PATCH",
    version: issue.version,
    body: input,
  });
  return z.object({ data: issueSchema }).parse(await response.json()).data;
}

const transactionSchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  reference: z.string().optional(),
  merchantTransactionId: z.string().optional(),
  providerReference: z.string().nullable().optional(),
  amountMinor: z.int().nonnegative(),
  currency: z.literal("BDT"),
  status: z.string(),
  method: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  verifiedAt: z.string().nullable().optional(),
  refundedAt: z.string().nullable().optional(),
  bookingReference: z.string().optional(),
  customerName: z.string().optional(),
  managerName: z.string().optional(),
  packageName: z.string().optional(),
  eventDate: z.string().optional(),
});
export type AdminTransaction = z.infer<typeof transactionSchema>;

export async function listAdminTransactions(options: {
  search?: string;
  status?: string;
  page?: number;
  signal?: AbortSignal;
}) {
  const query = params({
    search: options.search?.trim(),
    status: options.status,
    page: String(options.page ?? 1),
    pageSize: "10",
  });
  return readPage("/payments?" + query, transactionSchema, options.signal);
}

export async function getAdminPaymentSummary(signal?: AbortSignal) {
  const schema = z.object({
    grossReceivedMinor: z.string().regex(/^\d+$/),
    refundedMinor: z.string().regex(/^\d+$/),
    successfulCount: z.int().nonnegative(),
    outstandingMinor: z.string().regex(/^\d+$/),
    outstandingCount: z.int().nonnegative(),
  });
  return readData("/payments/summary", schema, signal);
}
