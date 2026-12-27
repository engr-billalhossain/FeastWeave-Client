import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Home from "@/app/(public)/page";
import { Catalogue } from "@/components/catalogue/catalogue";
import { PackageView } from "@/components/catalogue/package-view";
import { Categories } from "@/components/home/categories";
import { Featured } from "@/components/home/featured";
import { Hero } from "@/components/home/hero";
import { Testimonials } from "@/components/home/testimonials";
import { formatPrice } from "@/lib/catalogue";
import type { ReactNode } from "react";

vi.mock("next/image", () => ({
  default: ({ alt, src, onError }: { alt: string; src: string; onError?: () => void }) => (
    <img alt={alt} src={src} onError={onError} />
  ),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("categoryId=672400000000000000000001"),
}));
vi.mock("@/lib/auth-client", () => ({
  useViewer: () => ({
    viewer: null,
    pending: false,
    refetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

const category = { id: "cat-1", name: "Banquet" };
const offer = {
  id: "pkg-1",
  version: 2,
  category,
  name: "Wedding feast",
  summary: "Kacchi biryani served with cucumber salad",
  unitPriceMinor: 50000,
  minGuests: 10,
  currency: "BDT",
  cover: null,
};
const body = (data: unknown) => Response.json({ data });
const page = (data: unknown[]) =>
  Response.json({
    data,
    meta: { page: 1, pageSize: 3, total: data.length, totalPages: data.length ? 1 : 0 },
  });
const request = vi.fn<typeof fetch>();

function mount(content: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } });
  return render(<QueryClientProvider client={client}>{content}</QueryClientProvider>);
}

function mockReducedMotion(matches: boolean) {
  vi.stubGlobal("matchMedia", () => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
}

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("fetch", request);
  mockReducedMotion(true);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("hero photos rotate, wrap around and stop for reduced motion", () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  mockReducedMotion(false);
  const { rerender } = render(<Hero />);
  expect(screen.getByText(/Photo 1 of 3/)).toBeTruthy();
  act(() => vi.advanceTimersByTime(4000));
  expect(screen.getByText(/Photo 3 of 3/)).toBeTruthy();
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByText(/Photo 1 of 3/)).toBeTruthy();
  mockReducedMotion(true);
  rerender(<Hero />);
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByText(/Photo 1 of 3/)).toBeTruthy();
});

test("hero actions and four steps work independently of empty data", async () => {
  request.mockImplementation(async (url) =>
    String(url).includes("/packages") ? page([]) : body([]),
  );
  mount(<Home />);
  expect(screen.getByText("Loading catering packages")).toBeTruthy();
  expect(screen.getByText("Loading catering categories")).toBeTruthy();
  expect(screen.getByText("Loading testimonials")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Explore Catering Services" }).getAttribute("href")).toBe(
    "/packages",
  );
  expect(screen.getByRole("link", { name: "Become a Partner" }).getAttribute("href")).toBe(
    "/contact#partners",
  );
  const steps = within(screen.getByRole("region", { name: /From menu to table/ }));
  expect(steps.getAllByRole("listitem")).toHaveLength(4);
  expect(await screen.findByText(/no featured menus/)).toBeTruthy();
  expect((await screen.findByRole("link", { name: "Weddings" })).getAttribute("href")).toBe(
    "/packages?q=Wedding",
  );
  expect(screen.queryByText("From our hosts")).toBeNull();
  expect(screen.queryByText("Loading testimonials")).toBeNull();
  expect(screen.queryByRole("article")).toBeNull();
});

test("featured and ranked data link to actual results, with rates in minor units", async () => {
  request.mockImplementation(async (url) => {
    const path = new URL(String(url), window.location.origin).pathname;
    if (path.endsWith("/categories")) return body([category]);
    if (path.endsWith("/testimonials")) return body([]);
    return page([offer, { ...offer, id: "pkg-2", name: "Office lunch", unitPriceMinor: 25050 }]);
  });
  mount(<Home />);
  expect((await screen.findByRole("link", { name: "Banquet" })).getAttribute("href")).toBe(
    "/packages?categoryId=cat-1",
  );
  expect(request).toHaveBeenCalledWith(
    "/api/v1/categories",
    expect.objectContaining({ credentials: "omit" }),
  );
  const cards = await screen.findAllByRole("article");
  expect(cards).toHaveLength(2);
  const first = within(cards[0]!);
  expect(first.getByText(offer.summary)).toBeTruthy();
  expect(first.getByText(/Min. 10 guests/)).toBeTruthy();
  expect(first.getByText(/BDT\s500/)).toBeTruthy();
  expect(first.getByRole("link", { name: /View details/ }).getAttribute("href")).toBe(
    "/packages/pkg-1",
  );
  expect(within(cards[1]!).getByText(/BDT\s250.50/)).toBeTruthy();
  expect(request.mock.calls.map(([url]) => String(url))).toContainEqual(
    expect.stringContaining("/packages?featured=true&pageSize=3"),
  );
});

test("an invalid menu response is recoverable and no substitute price is displayed", async () => {
  request
    .mockResolvedValueOnce(page([{ ...offer, unitPriceMinor: -1 }]))
    .mockResolvedValueOnce(page([offer]));
  mount(<Featured />);
  const retry = await screen.findByRole("button", { name: "Try again" });
  expect(screen.queryByRole("article")).toBeNull();
  fireEvent.click(retry);
  expect(await screen.findByRole("article")).toBeTruthy();
  expect(screen.getByRole("img", { name: "No photo available" })).toBeTruthy();
});

test("the first five ranked categories show their artwork, descriptions and filtered links", async () => {
  const image = "https://images.example.test/table.webp";
  const rows = Array.from({ length: 6 }, (_, index) => ({
    id: "cat-" + index,
    name: "Party " + index,
    slug: "party-" + index,
    description: "Party menu " + index,
    image: index === 0 ? image : null,
    icon: index === 0 ? null : "cake",
  }));
  request.mockResolvedValueOnce(body(rows));
  mount(<Categories />);
  const first = await screen.findByRole("link", { name: "Party 0", description: "Party menu 0" });
  expect(first.getAttribute("href")).toBe("/packages?categoryId=cat-0");
  const photo = within(first).getByAltText("");
  expect(photo.getAttribute("src")).toBe(image);
  fireEvent.error(photo);
  expect(within(first).getByAltText("").getAttribute("src")).not.toBe(image);
  expect(screen.getByRole("link", { name: "Party 1" }).querySelector(".lucide-cake")).toBeTruthy();
  expect(screen.getAllByRole("link", { name: /^Party/ })).toHaveLength(5);
  expect(screen.queryByText("Party 5")).toBeNull();
  expect(screen.queryByText("Weddings")).toBeNull();
});

test("failed category reads keep occasion searches usable and retry independently", async () => {
  request
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(
      body([{ ...category, description: "Dinner service", icon: "utensils" }]),
    );
  mount(<Categories />);
  const retry = await screen.findByRole("button", { name: "Try again" });
  expect(screen.getByRole("link", { name: "Corporate" }).getAttribute("href")).toBe(
    "/packages?q=Corporate",
  );
  fireEvent.click(retry);
  expect(
    await screen.findByRole("link", { name: "Banquet", description: "Dinner service" }),
  ).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Corporate" })).toBeNull();
});

test("testimonials come only from the public projection and can recover after an outage", async () => {
  const feedback = "public-feedback-fixture";
  request
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(
      body([{ id: "review", feedback, rating: 4, customerName: "private-fixture" }]),
    );
  mount(<Testimonials />);
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("“" + feedback + "”")).toBeTruthy();
  expect(screen.getByText("4 out of 5 stars")).toBeTruthy();
  expect(screen.queryByText("private-fixture")).toBeNull();
});

test("category destinations apply the selected filter and preserve an empty result", async () => {
  const selected = { ...category, id: "672400000000000000000001" };
  request.mockImplementation(async (url) =>
    String(url).includes("/categories") ? body([selected]) : page([]),
  );
  mount(<Catalogue />);
  expect(await screen.findByText("No matching menus")).toBeTruthy();
  expect(screen.getByRole<HTMLInputElement>("radio", { name: "Banquet" }).checked).toBe(true);
  expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
  expect(
    request.mock.calls.some(
      ([url]) =>
        new URL(String(url), window.location.origin).searchParams.get("categoryId") === selected.id,
    ),
  ).toBe(true);
});

test("package details use the menu, minimum and actual unit price for the estimate", async () => {
  request.mockResolvedValueOnce(
    body({
      ...offer,
      business: { name: "Dhaka Table", description: "Test kitchen" },
      menu: [
        {
          id: "dish",
          name: "Kacchi biryani",
          description: "Main course",
          foodCategory: "Main",
          image: null,
        },
      ],
      additionalInfo: "",
    }),
  );
  mount(<PackageView packageId={offer.id} />);
  expect(await screen.findByText("Kacchi biryani")).toBeTruthy();
  expect(screen.getByText(/BDT\s5,000/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Add one guest" }));
  expect(screen.getByText(/BDT\s5,500/)).toBeTruthy();
  expect(formatPrice(25001)).toContain("250.01");
});
