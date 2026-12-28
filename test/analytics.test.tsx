import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { AnalyticsDashboard } from "@/components/dashboard/analytics-dashboard";
import { CustomerPayments } from "@/components/dashboard/customer-dashboard";
import { allTime, formatMinor, getOverview, type Overview } from "@/lib/analytics";
import type { DashboardAccount } from "@/lib/dashboard-account";

const api = vi.hoisted(() => ({ request: vi.fn(), account: vi.fn() }));
vi.mock("@/lib/dashboard-account", () => ({ dashboardRequest: api.request }));
vi.mock("@/components/auth/dashboard-guard", () => ({ useDashboardAccount: api.account }));

const admin: DashboardAccount = {
  profileId: "profile-admin",
  role: "Admin",
  active: true,
  user: { id: "a1", name: "Sam", email: "sam@example.test" },
};

// Same seven bookings and four attempts as the server's T25 integration fixture.
const t25: Overview = {
  userId: "a1",
  scope: "Admin",
  dateFrom: null,
  dateTo: null,
  timeZone: "Asia/Dhaka",
  currency: "BDT",
  customerCount: 2,
  managerCount: 2,
  packageCount: 3,
  bookingCount: 7,
  successfulCount: 2,
  grossReceivedMinor: "5800000",
  refundedMinor: "800000",
  netMinor: "5000000",
  outstandingCount: 2,
  outstandingMinor: "2200000",
  statusCounts: {
    Pending: 1,
    "Awaiting Payment": 0,
    Confirmed: 1,
    Preparation: 0,
    "In Progress": 0,
    Completed: 4,
    Rejected: 1,
    Cancelled: 0,
  },
  monthly: [
    {
      month: "2026-01",
      bookingCount: 4,
      successfulCount: 1,
      grossReceivedMinor: "5000000",
      refundedMinor: "0",
      netMinor: "5000000",
    },
    {
      month: "2026-02",
      bookingCount: 3,
      successfulCount: 1,
      grossReceivedMinor: "800000",
      refundedMinor: "800000",
      netMinor: "0",
    },
  ],
  popularPackages: [
    { id: "p1", name: "Wedding feast", count: 3 },
    { id: "p3", name: "Garden lunch", count: 2 },
  ],
  byManager: [
    { id: "m1", name: "Dhaka Table", count: 4 },
    { id: "m2", name: "Garden Kitchen", count: 3 },
  ],
  recent: [
    {
      id: "b7",
      reference: "FW-B7",
      packageName: "Garden lunch",
      eventDate: "2026-02-20",
      bookingStatus: "Pending",
      paymentStatus: "Pending",
    },
  ],
};

function response(data: unknown) {
  return { status: "response", response: Response.json({ data }) };
}

beforeEach(() => {
  api.account.mockReturnValue(admin);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  // Recharts measures the observed element's content box. jsdom has no layout.
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(420);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(220);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.useRealTimers();
});

function mount(children = <AnalyticsDashboard detailed />) {
  return render(<QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>);
}

test(
  "admin charts and equivalent tables use the same T25 aggregates without fetching booking pages",
  { timeout: 15000 },
  async () => {
    api.request.mockResolvedValueOnce(response(t25));
    const { container } = mount();
    const monthly = await screen.findByRole(
      "table",
      { name: /Monthly bookings and payments/ },
      { timeout: 10000 },
    );
    expect(
      within(monthly)
        .getAllByRole("row")
        .map((row) => row.textContent),
    ).toEqual([
      "MonthBookingsSuccessful transactionsGrossRefundsNet",
      "Jan 202641BDT 50,000BDT 0BDT 50,000",
      "Feb 202631BDT 8,000BDT 8,000BDT 0",
    ]);
    expect(screen.getByRole("article", { name: "Verified revenue" }).textContent).toContain(
      "BDT 58,000",
    );
    expect(screen.getByRole("article", { name: "Awaiting payment" }).textContent).toContain(
      "BDT 22,000",
    );
    const statuses = screen.getByRole("table", { name: "Bookings by status" });
    expect(within(statuses).getByText("Awaiting Payment").closest("tr")?.textContent).toBe(
      "Awaiting Payment0",
    );
    expect(within(statuses).getByText("Completed").closest("tr")?.textContent).toBe("Completed4");
    expect(within(statuses).getByText("Cancelled").closest("tr")?.textContent).toBe("Cancelled0");
    expect(screen.getByRole("table", { name: "Bookings by manager" }).textContent).toContain(
      "Dhaka Table4",
    );
    fireEvent.click(screen.getByText("Package data table"));
    expect(
      screen.getByRole("table", { name: "Accepted bookings by package" }).textContent,
    ).toContain("Wedding feast3");
    await waitFor(() =>
      expect(container.querySelectorAll(".recharts-surface").length).toBeGreaterThanOrEqual(3),
    );
    const revenue = screen.getByRole("application", { name: "Monthly revenue" });
    fireEvent.focus(revenue);
    fireEvent.keyDown(revenue, { key: "ArrowRight" });
    await screen.findByText("Gross · BDT 8,000");
    expect(screen.getByText("Refunds · BDT 8,000")).toBeTruthy();
    expect(screen.getByText("Net · BDT 0")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Bookings" }));
    expect(screen.getByRole("heading", { name: "Monthly bookings" })).toBeTruthy();
    expect(api.request).toHaveBeenCalledOnce();
    expect(api.request).toHaveBeenCalledWith(
      "/analytics/overview",
      expect.objectContaining({ signal: expect.anything() }),
    );
  },
);

test("overview supports bookings awaiting payment and reports from before that stage", async () => {
  api.request
    .mockResolvedValueOnce(
      response({
        ...t25,
        statusCounts: { ...t25.statusCounts, Pending: 0, "Awaiting Payment": 1 },
        recent: [{ ...t25.recent[0], bookingStatus: "Awaiting Payment" }],
      }),
    )
    .mockResolvedValueOnce(
      response({ ...t25, statusCounts: { ...t25.statusCounts, "Awaiting Payment": undefined } }),
    );
  const signal = new AbortController().signal;
  const current = await getOverview(admin, allTime, signal);
  expect(current.statusCounts["Awaiting Payment"]).toBe(1);
  expect(current.recent[0]?.bookingStatus).toBe("Awaiting Payment");
  const legacy = await getOverview(admin, allTime, signal);
  expect(legacy.statusCounts).toEqual(t25.statusCounts);
});

test("custom dates are validated, empty ranges can be reset, and only applied dates reach the API", async () => {
  api.request
    .mockResolvedValueOnce(response(t25))
    .mockResolvedValueOnce(
      response({
        ...t25,
        dateFrom: "2026-03-01",
        dateTo: "2026-03-31",
        monthly: [],
        recent: [],
        statusCounts: {
          Pending: 0,
          "Awaiting Payment": 0,
          Confirmed: 0,
          Preparation: 0,
          "In Progress": 0,
          Completed: 0,
          Rejected: 0,
          Cancelled: 0,
        },
        bookingCount: 0,
        outstandingCount: 0,
        successfulCount: 0,
        grossReceivedMinor: "0",
        refundedMinor: "0",
        netMinor: "0",
        outstandingMinor: "0",
        popularPackages: [],
        byManager: [],
      }),
    )
    .mockResolvedValueOnce(response(t25));
  mount();
  await screen.findByText("Total bookings");
  fireEvent.click(screen.getByRole("button", { name: "Date range" }));
  fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2026-03-01" } });
  fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2026-02-28" } });
  fireEvent.click(screen.getByText("Apply dates"));
  expect((await screen.findByRole("alert")).textContent).toContain("on or after");
  expect(api.request).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2026-03-31" } });
  fireEvent.click(screen.getByText("Apply dates"));
  expect(await screen.findByText("No activity in this period")).toBeTruthy();
  expect(api.request.mock.calls[1]?.[0]).toBe(
    "/analytics/overview?dateFrom=2026-03-01&dateTo=2026-03-31",
  );
  expect(screen.queryByText("Recent bookings")).toBeNull();
  fireEvent.click(screen.getByText("Show all dates"));
  await screen.findByText("Recent bookings");
  expect(api.request.mock.calls[2]?.[0]).toBe("/analytics/overview");
});

test("the current month preset uses the Dhaka date even on the previous UTC day", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-01-31T18:00:00Z"));
  api.request
    .mockResolvedValueOnce(response(t25))
    .mockResolvedValueOnce(response({ ...t25, dateFrom: "2026-02-01", dateTo: "2026-02-01" }));
  mount();
  await screen.findByText("Total bookings");
  fireEvent.click(screen.getByText("This month"));
  await waitFor(() =>
    expect(api.request.mock.calls[1]?.[0]).toBe(
      "/analytics/overview?dateFrom=2026-02-01&dateTo=2026-02-01",
    ),
  );
});

test("customer reports recover after failure and expose only personal data and detail links", async () => {
  api.account.mockReturnValue({ ...admin, role: "Customer" });
  api.request
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(response({ ...t25, scope: "Customer", nextEvent: null }));
  mount(<AnalyticsDashboard />);
  await screen.findByRole("alert");
  fireEvent.click(screen.getByText("Try again"));
  expect(await screen.findByRole("heading", { name: "Total paid" })).toBeTruthy();
  await screen.findByText("Monthly payments");
  expect(screen.getByRole("link", { name: "Garden lunch" }).getAttribute("href")).toBe(
    "/dashboard/customer/bookings/b7",
  );
  expect(screen.queryByText("Popular packages")).toBeNull();
  expect(screen.queryByText("Bookings by manager")).toBeNull();
});

test("a customer without bookings sees current menus separately from their own totals", async () => {
  api.account.mockReturnValue({ ...admin, role: "Customer" });
  api.request.mockResolvedValueOnce(
    response({
      ...t25,
      scope: "Customer",
      nextEvent: null,
      bookingCount: 0,
      statusCounts: Object.fromEntries(Object.keys(t25.statusCounts).map((key) => [key, 0])),
      outstandingCount: 0,
      successfulCount: 0,
      grossReceivedMinor: "0",
      refundedMinor: "0",
      netMinor: "0",
      outstandingMinor: "0",
      monthly: [],
      recent: [],
    }),
  );
  const offers = Array.from({ length: 4 }, (_, index) => ({
    id: "menu-" + index,
    name: "Lunch " + index,
    summary: "Rice and vegetables",
    category: { id: "lunch", name: "Lunch" },
    cover: null,
    minGuests: 10,
    unitPriceMinor: 50000,
    currency: "BDT",
  }));
  vi.stubGlobal("fetch", async () =>
    Response.json({
      data: offers,
      meta: { page: 1, pageSize: 12, total: 4, totalPages: 1 },
    }),
  );
  mount(<AnalyticsDashboard />);
  const link = await screen.findByRole("link", { name: "View all 4 packages" });
  expect(link.getAttribute("href")).toBe("/dashboard/customer/packages");
  const preview = screen.getByRole("region", { name: "Plan your first event" });
  expect(within(preview).getAllByRole("article")).toHaveLength(3);
  expect(within(preview).getByText("Lunch 0")).toBeTruthy();
  expect(screen.getByRole("article", { name: "Total bookings" }).textContent).toContain("0");
  expect(screen.queryByText("Recent bookings")).toBeNull();
});

test("manager sees package rankings without platform counts or manager breakdown", async () => {
  api.account.mockReturnValue({ ...admin, role: "Manager" });
  api.request.mockResolvedValueOnce(response({ ...t25, scope: "Manager" }));
  mount(<AnalyticsDashboard />);
  await screen.findByText("Popular packages");
  expect(screen.getByRole("link", { name: "Explore packages" }).getAttribute("href")).toBe(
    "/packages",
  );
  expect(screen.queryByText("Bookings by manager")).toBeNull();
  expect(screen.queryByText("Platform today")).toBeNull();
});

test("customer payment totals stay independent of the visible payment attempts", async () => {
  api.account.mockReturnValue({ ...admin, role: "Customer" });
  api.request.mockImplementation(async (path) =>
    path === "/analytics/payments"
      ? response({ ...t25, scope: "Customer" })
      : {
          status: "response",
          response: Response.json({
            data: [],
            meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
          }),
        },
  );
  mount(<CustomerPayments />);
  const total = await screen.findByRole("article", { name: "Total paid" });
  expect(total.textContent).toContain("BDT 58,000");
  expect(total.textContent).toContain("BDT 8,000 refunded");
});

test("responses from a different identity, role or interval are discarded", async () => {
  for (const change of [{ userId: "other" }, { scope: "Manager" }, { dateFrom: "2026-02-01" }]) {
    api.request.mockResolvedValueOnce(response({ ...t25, ...change }));
    await expect(getOverview(admin, allTime, new AbortController().signal)).rejects.toThrow(
      /doesn’t match/,
    );
  }
  expect(formatMinor("-1")).toBe("−BDT 0.01");
  expect(formatMinor("900719925474099301")).toBe("BDT 9,007,199,254,740,993.01");
});
