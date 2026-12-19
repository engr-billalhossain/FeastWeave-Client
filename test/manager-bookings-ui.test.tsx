import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  ManagerBookingRequests,
  ManagerConfirmedEvents,
} from "@/components/dashboard/manager-bookings";
import type { ManagerBooking } from "@/lib/manager-bookings";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  decide: vi.fn(),
  advance: vi.fn(),
}));

vi.mock("@/components/auth/dashboard-guard", () => ({
  useDashboardAccount: () => ({
    role: "Manager",
    user: { id: "manager-1", name: "Manager", email: "manager@example.test" },
  }),
}));
vi.mock("@/components/ui/motion", () => ({ usePrefersReducedMotion: () => true }));
vi.mock("@/lib/manager-bookings", async (original) => ({
  ...(await original<typeof import("@/lib/manager-bookings")>()),
  listManagerBookings: mocks.list,
  getManagerBooking: mocks.get,
  decideManagerBooking: mocks.decide,
  advanceManagerBooking: mocks.advance,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const booking = (status: ManagerBooking["bookingStatus"] = "Pending"): ManagerBooking => ({
  id: "booking-1",
  reference: "FW-1001",
  version: 2,
  bookingStatus: status,
  paymentStatus: "Pending",
  eventDate: "2027-05-01",
  guestCount: 40,
  venue: "Dhaka",
  canPay: status === "Completed",
  actions: [],
  customerName: "Ari Rahman",
  customerEmail: "ari@example.test",
  snapshot: {
    name: "Garden Table",
    packageVersion: 4,
    currency: "BDT",
    unitPriceMinor: 50000,
    totalMinor: 2000000,
    businessName: "Green Kitchen",
    menu: [{ id: "item-1", name: "Seasonal lunch", foodCategory: "Main" }],
  },
});

function renderPage(page: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>);
}

function pageOf(item: ManagerBooking) {
  return { data: [item], meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 } };
}

test("manager request decisions require confirmation before sending the accept action", async () => {
  const pending = booking();
  mocks.list.mockResolvedValue(pageOf(pending));
  mocks.get.mockResolvedValue(pending);
  mocks.decide.mockResolvedValue({ ...pending, bookingStatus: "Confirmed", version: 3 });
  renderPage(<ManagerBookingRequests />);

  await screen.findByText("Ari Rahman");
  fireEvent.click(screen.getByRole("button", { name: "Accept" }));
  expect(await screen.findByRole("heading", { name: "Accept this booking request?" })).toBeTruthy();
  expect(mocks.decide).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirm acceptance" }));

  await waitFor(() => expect(mocks.decide).toHaveBeenCalledWith(pending, "accept"));
});

test("confirmed event drawer shows detailed immutable terms and guarded stage confirmation", async () => {
  const inProgress = booking("In Progress");
  mocks.list.mockResolvedValue(pageOf(inProgress));
  mocks.get.mockResolvedValue(inProgress);
  mocks.advance.mockResolvedValue({
    ...inProgress,
    bookingStatus: "Completed",
    version: 3,
    canPay: true,
    paymentStatus: "Pending",
  });
  renderPage(<ManagerConfirmedEvents />);

  await screen.findByText("Garden Table");
  fireEvent.click(screen.getByRole("button", { name: "Details" }));
  expect(await screen.findByText("Seasonal lunch")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Move to Completed" }));
  expect(await screen.findByRole("heading", { name: "Move event to Completed?" })).toBeTruthy();
  expect(screen.getByText(/payment status will not be changed/i)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Confirm status change" }));

  await waitFor(() => expect(mocks.advance).toHaveBeenCalledWith(inProgress));
});
