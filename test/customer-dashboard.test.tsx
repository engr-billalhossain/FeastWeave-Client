import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CustomerBookingDetail } from "@/components/dashboard/customer-dashboard";
import type { CustomerBooking } from "@/lib/customer-dashboard";

const api = vi.hoisted(() => ({
  booking: null as CustomerBooking | null,
  cancel: vi.fn(),
  checkout: vi.fn(),
  review: vi.fn(),
}));

vi.mock("@/components/auth/dashboard-guard", () => ({
  useDashboardAccount: () => ({
    profileId: "customer-1",
    user: { id: "auth-customer-1", name: "Ava Guest", email: "ava@example.test" },
  }),
}));

vi.mock("@/lib/booking", async (original) => ({
  ...(await original<typeof import("@/lib/booking")>()),
  cancelBooking: api.cancel,
}));

vi.mock("@/lib/customer-dashboard", async (original) => {
  const actual = await original<typeof import("@/lib/customer-dashboard")>();
  return {
    ...actual,
    getCustomerBooking: async () => api.booking,
    getCustomerPayments: async () => ({
      data: [],
      meta: { page: 1, total: 0, totalPages: 0, pageSize: 10 },
    }),
    createCustomerCheckout: api.checkout,
    submitCustomerReview: api.review,
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function makeBooking(overrides: Partial<CustomerBooking> = {}): CustomerBooking {
  return {
    id: "0123456789abcdef01234567",
    reference: "FW-01234567",
    version: 3,
    bookingStatus: "Pending",
    paymentStatus: "Pending",
    eventDate: "2027-04-18",
    guestCount: 20,
    venue: "Dhaka Hall",
    canPay: false,
    actions: ["cancel"],
    customerId: "customer-1",
    snapshot: {
      name: "Garden feast",
      packageVersion: 1,
      currency: "BDT",
      unitPriceMinor: 50000,
      totalMinor: 1000000,
    },
    ...overrides,
  };
}

function mount(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  return render(
    <QueryClientProvider client={client}>
      <CustomerBookingDetail bookingId="0123456789abcdef01234567" />
    </QueryClientProvider>,
  );
}

test.each([
  ["Pending", true, false],
  ["Awaiting Payment", false, false],
  ["Awaiting Payment", true, true],
  ["Confirmed", true, true],
  ["Confirmed", false, false],
  ["Preparation", true, false],
  ["Completed", false, false],
  ["Completed", true, true],
] as const)(
  "payment CTA requires an eligible booking and server permission (%s, canPay=%s)",
  async (status, canPay, visible) => {
    api.booking = makeBooking({
      bookingStatus: status,
      canPay,
      actions: canPay ? ["checkout", "retry"] : [],
    });
    mount();
    if (visible) {
      expect(await screen.findByRole("button", { name: /Pay full amount/ })).toBeTruthy();
    } else {
      await screen.findByText("Garden feast");
      expect(screen.queryByRole("button", { name: /Pay full amount/ })).toBeNull();
    }
  },
);

test("accepted requests show the balance, payment stage, and allowed actions", async () => {
  api.booking = makeBooking({
    bookingStatus: "Awaiting Payment",
    canPay: true,
    actions: ["cancel", "checkout", "retry"],
  });
  mount();
  expect(await screen.findByText("Total due")).toBeTruthy();
  expect(screen.getByText("Current status").closest("li")?.textContent).toContain(
    "Awaiting Payment",
  );
  expect(screen.getByRole("button", { name: "Pay full amount" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Cancel booking" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Review your experience" })).toBeNull();
});

test.each([
  { activeAttemptId: "attempt-1" },
  { reconciliationRequired: true },
  { actions: [] },
  { paymentStatus: "Paid" },
] satisfies Partial<CustomerBooking>[])(
  "an unavailable payment or action blocks checkout and cancellation (%o)",
  async (changes) => {
    api.booking = makeBooking({
      bookingStatus: "Awaiting Payment",
      canPay: true,
      actions: ["cancel", "checkout"],
      ...changes,
    });
    mount();
    await screen.findByText("Garden feast");
    expect(screen.queryByRole("button", { name: "Pay full amount" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel booking" })).toBeNull();
  },
);

test("checkout reuses a key until the server reports a failed attempt", async () => {
  api.booking = makeBooking({
    bookingStatus: "Awaiting Payment",
    canPay: true,
    actions: ["checkout"],
  });
  api.checkout.mockRejectedValueOnce(new Error("Connection interrupted")).mockResolvedValue(null);
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Pay full amount" }));
  await screen.findByText("Connection interrupted");

  api.booking = { ...api.booking, version: 5, paymentStatus: "Failed", actions: ["retry"] };
  fireEvent.click(screen.getByRole("button", { name: "Pay full amount" }));
  fireEvent.click(await screen.findByRole("button", { name: "Retry full payment" }));
  await waitFor(() => expect(api.checkout).toHaveBeenCalledTimes(3));
  const keys = api.checkout.mock.calls.map(([, key]) => key);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});

test.each(["Pending", "Awaiting Payment"] as const)(
  "the owner can cancel a %s booking with permission",
  async (bookingStatus) => {
    api.booking = makeBooking({ bookingStatus });
    mount();
    expect(await screen.findByRole("button", { name: "Cancel booking" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    expect(await screen.findByText("Cancel this booking?")).toBeTruthy();
    api.cancel.mockResolvedValue({});
    fireEvent.click(screen.getByRole("button", { name: "Yes, cancel booking" }));
    await waitFor(() => expect(api.cancel).toHaveBeenCalledWith("0123456789abcdef01234567", 3));
  },
);

test("a pending booking returned with a different owner has no cancellation control", async () => {
  api.booking = makeBooking({ customerId: "another-customer" });
  mount();
  expect(await screen.findByText("Booking not found")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Cancel booking" })).toBeNull();
});

test("review form is limited to completed and paid bookings and submits validated feedback", async () => {
  api.booking = makeBooking({ bookingStatus: "Completed", paymentStatus: "Pending", actions: [] });
  mount();
  await screen.findByText("Garden feast");
  expect(screen.queryByRole("heading", { name: "Review your experience" })).toBeNull();

  api.booking = makeBooking({ bookingStatus: "Completed", paymentStatus: "Paid", actions: [] });
  cleanup();
  const client = new QueryClient();
  const detail = mount(client);
  expect(await screen.findByRole("heading", { name: "Review your experience" })).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "5 stars" }));
  fireEvent.change(screen.getByRole("textbox", { name: /Your feedback/ }), {
    target: { value: "Excellent food and service." },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  api.review.mockResolvedValue(undefined);
  fireEvent.click(screen.getByRole("button", { name: "Submit review" }));

  await waitFor(() =>
    expect(api.review).toHaveBeenCalledWith("0123456789abcdef01234567", {
      rating: 5,
      feedback: "Excellent food and service.",
      publishConsent: true,
    }),
  );
  expect(await screen.findByText("Your review has been submitted. Thank you.")).toBeTruthy();
  detail.unmount();
  mount(client);
  expect(await screen.findByText(/already submitted a review/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Submit review" })).toBeNull();
});
