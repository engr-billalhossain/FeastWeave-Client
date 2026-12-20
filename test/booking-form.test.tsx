import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, type RenderResult } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { BookingFlow } from "@/components/booking/booking-flow";
import { BookingRequestError } from "@/lib/booking";

const api = vi.hoisted(() => ({
  requests: [] as { path: string; options: Record<string, unknown> }[],
  fail: null as Error | null,
  result: {
    id: "booking-1",
    reference: "FW-BOOKING1",
    version: 1,
    bookingStatus: "Pending",
    paymentStatus: "Pending",
    eventDate: "2027-04-18",
    guestCount: 101,
    venue: "Example Hall, Dhaka",
    canPay: false,
    actions: ["cancel"],
    snapshot: {
      name: "Wedding feast",
      packageVersion: 2,
      currency: "BDT",
      unitPriceMinor: 50000,
      totalMinor: 5050000,
    },
  },
}));

vi.mock("@/lib/dashboard-account", () => ({
  dashboardRequest: async (path: string, options: Record<string, unknown>) => {
    api.requests.push({ path, options });
    if (api.fail) {
      const error = api.fail;
      api.fail = null;
      throw error;
    }
    return { status: "response", response: Response.json({ data: api.result }) };
  },
}));

vi.mock("@/lib/auth-client", () => ({
  useViewer: () => ({
    viewer: { role: "Customer", user: { name: "Ava Rahman" } },
    pending: false,
    refetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

const offer = {
  id: "pkg-1",
  version: 2,
  name: "Wedding feast",
  category: { id: "cat-1", name: "Banquet" },
  cover: "https://images.example.test/cover.webp",
  images: [],
  summary: "A celebratory spread",
  unitPriceMinor: 50000,
  currency: "BDT",
  minGuests: 10,
  business: { name: "Dhaka Table", description: "Test kitchen" },
  menu: [
    {
      id: "dish-1",
      name: "Kacchi biryani",
      description: "Fragrant rice",
      foodCategory: "Main",
      image: null,
    },
  ],
  additionalInfo: "",
};

const request = vi.fn<typeof fetch>();
let keys = 0;

function mount(content: ReactNode): RenderResult {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(<QueryClientProvider client={client}>{content}</QueryClientProvider>);
}

async function fillEvent(guests = "101") {
  fireEvent.change(await screen.findByLabelText(/Event type/), { target: { value: "Wedding" } });
  fireEvent.change(screen.getByLabelText(/Event date/), { target: { value: "2027-04-18" } });
  fireEvent.change(screen.getByLabelText(/Guest count/), { target: { value: guests } });
  fireEvent.change(screen.getByLabelText(/Event location/), {
    target: { value: "Example Hall, Dhaka" },
  });
}

async function reachReview() {
  await fillEvent();
  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
  await screen.findByText(/How can we reach you/);
  fireEvent.change(screen.getByLabelText(/Contact number/), {
    target: { value: "+8801712345678" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
  return screen.findByText(/Review your request/);
}

beforeEach(() => {
  api.requests.length = 0;
  api.fail = null;
  keys = 0;
  request.mockReset();
  request.mockImplementation(async () => Response.json({ data: offer }));
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    configurable: true,
    value: () => "key-" + ++keys,
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("the stepper validates each step and the estimate follows the guest count", async () => {
  mount(<BookingFlow packageId="pkg-1" />);
  await screen.findByText("Plan your event");
  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
  expect(await screen.findByText("Choose an event type.")).toBeTruthy();
  expect(screen.getByText("Enter the event venue.")).toBeTruthy();
  expect(screen.queryByText(/How can we reach you/)).toBeNull();

  await fillEvent("101");
  expect(screen.getByText(/50,500/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Guest count/), { target: { value: "5" } });
  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
  expect(await screen.findByText(/needs at least 10 guests/)).toBeTruthy();
});

test("a submission sends the observed revision and reuses its key after a failure", async () => {
  mount(<BookingFlow packageId="pkg-1" />);
  await reachReview();
  expect(api.requests).toHaveLength(0);
  expect(document.activeElement?.textContent).toMatch(/Review your request/);
  api.fail = new BookingRequestError(503, "UNAVAILABLE", "Try again.");
  fireEvent.click(screen.getByRole("button", { name: /Send booking request/ }));
  expect(await screen.findByRole("alert")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: /Send booking request/ }));
  expect(await screen.findByText("Your booking is pending")).toBeTruthy();
  expect(api.requests).toHaveLength(2);
  const [first, second] = api.requests;
  expect(first?.path).toBe("/bookings");
  expect(second?.path).toBe("/bookings");
  expect(first?.options.idempotencyKey).toBe(second?.options.idempotencyKey);
  const body = first?.options.body as Record<string, unknown>;
  expect(body).toMatchObject({
    packageId: "pkg-1",
    packageVersion: 2,
    guestCount: 101,
    eventType: "Wedding",
    contact: "+8801712345678",
    venue: "Example Hall, Dhaka",
    specialRequirements: "",
  });
  expect(screen.getByText("FW-BOOKING1")).toBeTruthy();
  expect(screen.getByText(/BDT\s50,500/)).toBeTruthy();
});

test("stale terms are reported with a way back to the updated offer", async () => {
  mount(<BookingFlow packageId="pkg-1" />);
  await reachReview();
  api.fail = new BookingRequestError(
    409,
    "OFFER_CHANGED",
    "The offer changed. Review its current terms.",
  );
  fireEvent.click(screen.getByRole("button", { name: /Send booking request/ }));
  const review = await screen.findByRole("button", { name: "Review updated terms" });
  expect(screen.getByText(/The offer changed/)).toBeTruthy();
  fireEvent.click(review);
  expect(await screen.findByText("Plan your event")).toBeTruthy();
  expect(api.requests).toHaveLength(1);
});
