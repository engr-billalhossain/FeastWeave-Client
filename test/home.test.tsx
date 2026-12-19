import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Home from "@/app/(public)/page";
import { Catalogue } from "@/components/catalogue/catalogue";
import { PackageView } from "@/components/catalogue/package-view";
import { Featured } from "@/components/home/featured";
import { Testimonials } from "@/components/home/testimonials";
import { formatPrice } from "@/lib/catalogue";
import type { ReactNode } from "react";

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => (alt ? <span role="img" aria-label={alt} /> : null),
}));
vi.mock("next/form", () => ({ default: "form" }));

const category = { id: "cat-1", name: "Banquet" };
const offer = {
  id: "pkg-1",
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

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
});
afterEach(cleanup);

test("hero actions, manual photo controls and four steps work independently of empty data", async () => {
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
  fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
  expect(screen.getByText(/Photo 3 of 3/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
  expect(screen.getByText(/Photo 1 of 3/)).toBeTruthy();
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
    const path = new URL(String(url)).pathname;
    if (path.endsWith("/categories")) return body([category]);
    if (path.endsWith("/testimonials")) return body([]);
    return page([offer, { ...offer, id: "pkg-2", name: "Office lunch", unitPriceMinor: 25050 }]);
  });
  mount(<Home />);
  expect((await screen.findByRole("link", { name: "Banquet" })).getAttribute("href")).toBe(
    "/packages?categoryId=cat-1",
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
  request.mockImplementation(async (url) =>
    String(url).includes("/categories") ? body([category]) : page([]),
  );
  mount(<Catalogue categoryId="cat-1" page={1} q="" />);
  expect(await screen.findByText("No matching menus")).toBeTruthy();
  expect(screen.getByRole<HTMLSelectElement>("combobox").value).toBe("cat-1");
  expect(screen.getByRole("link", { name: "Clear filters" }).getAttribute("href")).toBe(
    "/packages",
  );
  expect(
    request.mock.calls.some(
      ([url]) => new URL(String(url)).searchParams.get("categoryId") === category.id,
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
