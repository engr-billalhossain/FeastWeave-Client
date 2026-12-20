import { z } from "zod";
import { dashboardRequest } from "./dashboard-account";

const notificationSchema = z.object({
  id: z.string().min(1),
  bookingId: z.string().min(1),
  type: z.string().min(1),
  summary: z.string().min(1),
  createdAt: z.string().min(1),
  readAt: z.string().nullable().optional(),
});

const notificationPageSchema = z.object({
  data: z.array(notificationSchema),
  meta: z
    .object({
      page: z.int().positive(),
      pageSize: z.int().positive(),
      total: z.int().nonnegative(),
      totalPages: z.int().nonnegative(),
      unreadTotal: z.int().nonnegative().optional(),
    })
    .optional(),
});

export type AppNotification = z.infer<typeof notificationSchema>;

export class NotificationError extends Error {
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
    throw new NotificationError("Your session expired. Sign in and try again.", 401);
  }
  if (result.status === "disabled") {
    throw new NotificationError("This account is unavailable.", 403);
  }
  if (!result.response.ok) {
    let message = "We couldn’t load your notifications. Try again.";
    try {
      const body: unknown = await result.response.json();
      const parsed = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
      if (parsed.success) message = parsed.data.error.message;
    } catch {
      // Keep the actionable fallback when the API does not return JSON.
    }
    throw new NotificationError(message, result.response.status);
  }
  return result.response;
}

export async function getNotifications(signal?: AbortSignal, unread = false, page = 1) {
  const params = new URLSearchParams({ page: String(page), pageSize: unread ? "1" : "10" });
  if (unread) params.set("unread", "true");
  const response = await responseFor("/notifications?" + params, { signal });
  return notificationPageSchema.parse(await response.json());
}

export async function markNotificationRead(id: string) {
  const response = await responseFor("/notifications/" + encodeURIComponent(id) + "/read", {
    method: "PATCH",
    body: {},
  });
  const parsed = z
    .object({ data: z.object({ id: z.string().min(1), readAt: z.string().min(1) }) })
    .safeParse(await response.json());
  if (!parsed.success) {
    throw new NotificationError("The notification could not be marked as read.", 500);
  }
  return parsed.data.data;
}
