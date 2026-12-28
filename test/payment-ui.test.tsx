import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

const api = vi.hoisted(() => ({
  payment: vi.fn(),
  summary: vi.fn(),
  awaiting: vi.fn(),
  payments: vi.fn(),
}));

vi.mock("@/components/auth/dashboard-guard", () => ({
  useDashboardAccount: () => ({ user: { id: "manager-1" }, role: "Manager" }),
}));

vi.mock("@/lib/customer-dashboard", async (original) => ({
  ...(await original<typeof import("@/lib/customer-dashboard")>()),
  getCustomerPaymentByTransactionId: api.payment,
}));

vi.mock("@/lib/manager-bookings", async (original) => ({
  ...(await original<typeof import("@/lib/manager-bookings")>()),
  getManagerPaymentSummary: api.summary,
  listManagerBookings: api.awaiting,
  listManagerPayments: api.payments,
}));

import { ManagerPayments } from "@/components/dashboard/manager-payments";
import { PaymentResult } from "@/components/dashboard/payment-result";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function mount(children: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

test("payment return displays success only when the authenticated API reports Paid", async () => {
  api.payment.mockResolvedValue({
    id: "payment-1",
    bookingId: "booking-1",
    reference: "000000000000000000000001",
    merchantTransactionId: "000000000000000000000001",
    amountMinor: 12500,
    currency: "BDT",
    status: "Paid",
    method: "VISA",
  });
  mount(<PaymentResult transactionId="000000000000000000000001" />);
  expect(await screen.findByRole("heading", { name: "Payment verified" })).toBeTruthy();
  expect(
    screen.getByText("SSLCOMMERZ confirmed this payment. Your booking balance is settled."),
  ).toBeTruthy();
});

test("a gateway success landing remains pending until the server confirms the transaction", async () => {
  api.payment.mockResolvedValue({
    id: "payment-1",
    bookingId: "booking-1",
    reference: "000000000000000000000001",
    amountMinor: 12500,
    currency: "BDT",
    status: "Pending",
  });
  mount(<PaymentResult transactionId="000000000000000000000001" />);
  expect(
    await screen.findByRole("heading", { name: "Payment verification in progress" }),
  ).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Payment verified" })).toBeNull();
});

test.each(["Awaiting Payment", "Confirmed", "Completed"])(
  "manager history shows the original balance for %s bookings",
  async (bookingStatus) => {
    api.summary.mockResolvedValue({
      grossReceivedMinor: "250000",
      refundedMinor: "250000",
      successfulCount: 1,
      outstandingMinor: "500000",
      outstandingCount: 1,
    });
    api.payments.mockResolvedValue({
      data: [],
      meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
    });
    api.awaiting.mockResolvedValue({
      data: [
        {
          id: "booking-1",
          reference: "FW-1001",
          bookingStatus,
          paymentStatus: "Pending",
          eventDate: "2027-04-18",
          guestCount: 10,
          venue: "Dhaka Hall",
          canPay: false,
          actions: [],
          customerName: "Ava Guest",
          snapshot: {
            name: "Garden feast",
            packageVersion: 1,
            currency: "BDT",
            unitPriceMinor: 50000,
            totalMinor: 500000,
          },
        },
      ],
      meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    });
    mount(<ManagerPayments />);
    expect(await screen.findByText("Bookings awaiting payment")).toBeTruthy();
    expect(api.awaiting).toHaveBeenCalledWith(expect.objectContaining({ awaitingPayment: true }));
    expect(api.awaiting.mock.calls[0]?.[0].view).toBeUndefined();
    expect(screen.getByText("1 unpaid booking")).toBeTruthy();
    expect(screen.getByText(/FW-1001.*Garden feast.*Apr 18, 2027/)).toBeTruthy();
    expect(screen.getByText("BDT 2,500 refunded")).toBeTruthy();
    expect(screen.getAllByText("BDT 5,000")).toHaveLength(2);
  },
);
