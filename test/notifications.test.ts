import { afterEach, expect, test, vi } from "vitest";

const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/dashboard-account", () => ({ dashboardRequest: request }));

import { getNotifications, markNotificationRead } from "@/lib/notifications";

afterEach(() => request.mockReset());

test("notification reads are paged and preserve server status and read time", async () => {
  const notice = {
    id: "notice-1",
    bookingId: "booking-1",
    type: "booking.accepted",
    summary: "Your booking was accepted.",
    createdAt: "2027-04-18T10:00:00.000Z",
    readAt: null,
  };
  request.mockResolvedValue({
    status: "response",
    response: Response.json({
      data: [notice],
      meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    }),
  });
  await expect(getNotifications()).resolves.toMatchObject({ data: [notice] });
  expect(request).toHaveBeenCalledWith("/notifications?page=1&pageSize=10", {
    signal: undefined,
  });

  request.mockResolvedValue({
    status: "response",
    response: Response.json({ data: { id: notice.id, readAt: "2027-04-18T10:01:00.000Z" } }),
  });
  await expect(markNotificationRead(notice.id)).resolves.toEqual({
    id: notice.id,
    readAt: "2027-04-18T10:01:00.000Z",
  });
  expect(request).toHaveBeenLastCalledWith("/notifications/notice-1/read", {
    method: "PATCH",
    body: {},
  });
});
