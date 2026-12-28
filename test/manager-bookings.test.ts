import { afterEach, expect, test, vi } from "vitest";

const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/dashboard-account", () => ({ dashboardRequest: request }));

import {
  advanceManagerBooking,
  decideManagerBooking,
  isPaymentEligible,
  listManagerBookings,
  type ManagerBooking,
} from "@/lib/manager-bookings";

afterEach(() => request.mockReset());

const booking = (status: ManagerBooking["bookingStatus"] = "Pending"): ManagerBooking => ({
  id: "booking-one",
  reference: "FW-1001",
  version: 3,
  bookingStatus: status,
  paymentStatus: "Pending",
  eventDate: "2027-05-01",
  guestCount: 40,
  venue: "Dhaka",
  canPay: false,
  actions: [],
  snapshot: {
    name: "Garden Table",
    packageVersion: 2,
    currency: "BDT",
    unitPriceMinor: 50000,
    totalMinor: 2000000,
  },
});

test("manager booking reads use the assigned-workspace view and filters", async () => {
  request.mockResolvedValue({
    status: "response",
    response: Response.json({
      data: [booking()],
      meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    }),
  });
  const result = await listManagerBookings({
    view: "requests",
    search: "FW-1001",
    bookingStatus: "Pending",
  });
  expect(result.data[0]?.reference).toBe("FW-1001");
  expect(request).toHaveBeenCalledWith(
    "/bookings?view=requests&page=1&pageSize=10&search=FW-1001&bookingStatus=Pending",
    { signal: undefined },
  );
});

test("outstanding balances include all payable stages across requests and events", async () => {
  const due = [booking("Awaiting Payment"), booking("Confirmed"), booking("Completed")];
  request.mockResolvedValueOnce({
    status: "response",
    response: Response.json({
      data: due,
      meta: { page: 1, pageSize: 10, total: 3, totalPages: 1 },
    }),
  });
  const result = await listManagerBookings({ awaitingPayment: true });
  expect(result.data).toEqual(due);
  expect(request).toHaveBeenCalledWith("/bookings?page=1&pageSize=10&awaitingPayment=true", {
    signal: undefined,
  });
});

test("manager decisions carry the current version and only the decision", async () => {
  request.mockResolvedValue({
    status: "response",
    response: Response.json({ data: { ...booking("Awaiting Payment"), version: 4, canPay: true } }),
  });
  const accepted = await decideManagerBooking(booking(), "accept");
  expect(accepted.bookingStatus).toBe("Awaiting Payment");
  expect(isPaymentEligible(accepted)).toBe(true);
  expect(isPaymentEligible({ ...accepted, canPay: false })).toBe(false);
  expect(isPaymentEligible({ ...booking("Confirmed"), canPay: true })).toBe(true);
  expect(request).toHaveBeenCalledWith("/bookings/booking-one/decision", {
    method: "POST",
    version: 3,
    body: { decision: "accept" },
  });
});

test("client refuses out-of-order transitions and completion preserves payment status", async () => {
  await expect(advanceManagerBooking(booking())).rejects.toThrow("cannot move");
  await expect(advanceManagerBooking(booking("Awaiting Payment"))).rejects.toThrow("cannot move");
  await expect(decideManagerBooking(booking("Awaiting Payment"), "accept")).rejects.toThrow(
    "Only pending",
  );
  expect(request).not.toHaveBeenCalled();

  const completed = {
    ...booking("Completed"),
    version: 4,
    canPay: true,
  };
  request.mockResolvedValueOnce({
    status: "response",
    response: Response.json({ data: completed }),
  });
  const result = await advanceManagerBooking(booking("In Progress"));
  expect(result.paymentStatus).toBe("Pending");
  expect(result.canPay).toBe(true);
  expect(request).toHaveBeenCalledWith("/bookings/booking-one/progress", {
    method: "POST",
    version: 3,
    body: { nextStatus: "Completed" },
  });
  expect(isPaymentEligible(result)).toBe(true);
});

test("client rejects unexpected payment-status changes in the progress response", async () => {
  request.mockResolvedValue({
    status: "response",
    response: Response.json({
      data: { ...booking("Completed"), version: 4, paymentStatus: "Paid", canPay: false },
    }),
  });
  await expect(advanceManagerBooking(booking("In Progress"))).rejects.toThrow("unexpected status");
});
