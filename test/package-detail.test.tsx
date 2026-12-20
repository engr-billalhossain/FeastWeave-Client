import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PackageView } from "@/components/catalogue/package-view";

const auth = vi.hoisted(() => ({ role: null as "Customer" | "Manager" | null }));
vi.mock("@/lib/auth-client", () => ({
  useViewer: () => ({
    viewer: auth.role ? { role: auth.role, user: { id: "viewer" } } : null,
    pending: false,
    refetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));
vi.mock("@/lib/workspace", () => ({ isSaved: async () => false, setSaved: async () => undefined }));
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

const detail = {
  id: "pkg-1",
  version: 3,
  name: "Royal Wedding Feast",
  category: { id: "cat-1", name: "Banquet" },
  cover: "https://images.example.test/cover.webp",
  images: ["https://images.example.test/hall.webp"],
  summary: "A celebratory spread for large gatherings",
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
    {
      id: "dish-2",
      name: "Mutton curry",
      description: "Slow cooked",
      foodCategory: "Main",
      image: "https://images.example.test/curry.webp",
    },
    {
      id: "dish-3",
      name: "Mistiri doi",
      description: "Sweet yoghurt",
      foodCategory: "Dessert",
      image: null,
    },
  ],
  additionalInfo: "Serving utensils included.",
};

const request = vi.fn<typeof fetch>();

function mount(content: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(<QueryClientProvider client={client}>{content}</QueryClientProvider>);
}

beforeEach(() => {
  auth.role = null;
  request.mockReset();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  request.mockImplementation(async () => Response.json({ data: detail }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("a guest keeps the selected package through sign-in", async () => {
  mount(<PackageView packageId={detail.id} />);
  const link = await screen.findByRole("link", { name: /Sign in to book/ });
  expect(link.getAttribute("href")).toBe("/login?returnTo=%2Fbook%2Fpkg-1");
  expect(screen.queryByRole("link", { name: /Book this package/ })).toBeNull();
});

test("only a customer gets a direct booking link", async () => {
  auth.role = "Customer";
  mount(<PackageView packageId={detail.id} />);
  expect(
    (await screen.findByRole("link", { name: /Book this package/ })).getAttribute("href"),
  ).toBe("/book/pkg-1");

  cleanup();
  auth.role = "Manager";
  mount(<PackageView packageId={detail.id} />);
  expect(await screen.findByRole("button", { name: /customer account to book/ })).toBeTruthy();
});

test("an unavailable package cannot enter the booking flow", async () => {
  request.mockResolvedValueOnce(new Response(null, { status: 404 }));
  mount(<PackageView packageId={detail.id} />);
  expect(await screen.findByText(/isn’t available/)).toBeTruthy();
  expect(screen.getByRole("link", { name: /Browse all packages/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /book/ })).toBeNull();
});

test("the gallery opens in a dialog and supports button and keyboard navigation", async () => {
  mount(<PackageView packageId={detail.id} />);
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Open photo gallery for Royal Wedding Feast, 3 photos",
    }),
  );
  const dialog = await screen.findByRole("dialog", { name: "Royal Wedding Feast photo gallery" });
  expect(within(dialog).getByText("1 of 3")).toBeTruthy();

  fireEvent.click(within(dialog).getByRole("button", { name: "Next photo" }));
  expect(await within(dialog).findByText("2 of 3")).toBeTruthy();
  fireEvent.keyDown(dialog, { key: "ArrowLeft" });
  expect(within(dialog).getByText("1 of 3")).toBeTruthy();
});

test("menu, additional information and catering partner come from the API data", async () => {
  mount(<PackageView packageId={detail.id} />);
  expect(await screen.findByRole("heading", { name: /Main/ })).toBeTruthy();
  expect(screen.getByRole("heading", { name: /Dessert/ })).toBeTruthy();
  expect(screen.getByText("Kacchi biryani")).toBeTruthy();
  expect(screen.getByText("Mistiri doi")).toBeTruthy();
  expect(screen.getByText("Serving utensils included.")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Dhaka Table" })).toBeTruthy();
});
