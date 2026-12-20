import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AdminManagers, AdminTransactions } from "@/components/dashboard/admin-dashboard";

const mocks = vi.hoisted(() => ({ account: vi.fn(), http: vi.fn<typeof fetch>() }));
vi.mock("@/components/auth/dashboard-guard", () => ({ useDashboardAccount: mocks.account }));
vi.mock("@/lib/auth-client", () => ({
  authClient: { token: async () => ({ data: { token: "admin-issued" } }) },
}));

const manager = {
  id: "manager-profile",
  user: { id: "manager-user", name: "Amina Caterer", email: "amina@example.test", image: null },
  role: "Manager",
  active: true,
  version: 7,
  createdAt: "2026-01-10T00:00:00.000Z",
  business: {
    id: "business-id",
    name: "Amina's Kitchen",
    description: "Seasonal catering",
    phone: "+8801712345678",
    address: "Dhaka",
    authorized: true,
  },
  packageCount: 3,
  bookingCount: 5,
};

function mount(node: ReactNode) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {node}
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.http);
  mocks.account.mockReturnValue({ user: { id: "admin-1" }, role: "Admin" });
});
afterEach(cleanup);

test("manager deactivation requires confirmation and sends a reason with the reviewed version", async () => {
  mocks.http.mockImplementation(async (input, init) => {
    if (init?.method === "PATCH") return Response.json({ data: { version: 8, active: false } });
    return Response.json({
      data: [manager],
      meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    });
  });
  mount(<AdminManagers />);
  fireEvent.click(await screen.findByRole("button", { name: "Inspect" }));
  fireEvent.click(screen.getByRole("button", { name: "Deactivate manager" }));
  fireEvent.change(await screen.findByLabelText(/Reason/), {
    target: { value: "Repeated safety complaints" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Confirm change" }));

  await waitFor(() => {
    const request = mocks.http.mock.calls.find(([input]) =>
      String(input).endsWith("/admin/managers/manager-profile/access"),
    );
    expect(request).toBeDefined();
    expect(request?.[1]).toEqual(
      expect.objectContaining({
        method: "PATCH",
        headers: expect.objectContaining({
          Authorization: "Bearer admin-issued",
          "If-Match": '"7"',
        }),
      }),
    );
    expect(JSON.parse(String(request?.[1]?.body))).toEqual({
      active: false,
      reason: "Repeated safety complaints",
    });
  });
});

test("transaction monitoring is read-only and shows server payment status", async () => {
  mocks.http.mockImplementation(async (input) => {
    const url = String(input);
    if (url.includes("/payments/summary")) {
      return Response.json({
        data: {
          grossReceivedMinor: "125000",
          refundedMinor: "0",
          successfulCount: 1,
          outstandingMinor: "25000",
          outstandingCount: 1,
        },
      });
    }
    return Response.json({
      data: [
        {
          id: "transaction-1",
          bookingId: "booking-1",
          merchantTransactionId: "txn-1",
          providerReference: "provider-verified",
          amountMinor: 125000,
          currency: "BDT",
          status: "Paid",
          method: "Card",
          createdAt: "2026-01-10T00:00:00.000Z",
          verifiedAt: "2026-01-10T00:01:00.000Z",
          refundedAt: null,
          bookingReference: "FW-1001",
          customerName: "Rafi",
          packageName: "Garden feast",
          eventDate: "2026-02-01",
        },
      ],
      meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
    });
  });
  mount(<AdminTransactions />);
  expect(await screen.findByText("Paid")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /mark.*paid|refund|settle/i })).toBeNull();
  expect(
    mocks.http.mock.calls.every(([, options]) => !options?.method || options.method === "GET"),
  ).toBe(true);
});
