import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Catalogue } from "@/components/catalogue/catalogue";
import type { PublicCategory } from "@/lib/catalogue";
import { packagesHref, priceInput, priceMinor, readPackageFilters } from "@/lib/package-search";

// Mirror the App Router's native-history integration: useSearchParams follows
// window.location and re-renders when pushState/replaceState changes it.
const nav = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  let snapshot = { search: "", params: new URLSearchParams() };
  return {
    listeners,
    notify: () => listeners.forEach((listener) => listener()),
    get: () => {
      const search = window.location.search;
      if (snapshot.search !== search) snapshot = { search, params: new URLSearchParams(search) };
      return snapshot.params;
    },
  };
});
vi.mock("next/navigation", async () => {
  const React = await import("react");
  return {
    useSearchParams: () =>
      React.useSyncExternalStore(
        (listener) => {
          nav.listeners.add(listener);
          return () => nav.listeners.delete(listener);
        },
        nav.get,
        () => new URLSearchParams(),
      ),
  };
});
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

const categoryId = "672400000000000000000001";
const category: PublicCategory = {
  id: categoryId,
  name: "Banquet",
  slug: "banquet",
  description: "Wedding and reception menus",
  icon: "utensils",
  image: null,
};
const offer = (id: string, name: string, price: number) => ({
  id,
  name,
  summary: name + " summary",
  category: { id: categoryId, name: "Banquet" },
  cover: null,
  unitPriceMinor: price,
  currency: "BDT" as const,
  minGuests: 10,
});

const request = vi.fn<typeof fetch>();
const scrollIntoView = HTMLElement.prototype.scrollIntoView;
const history = vi.hoisted(() => ({
  push: undefined as unknown as History["pushState"],
  replace: undefined as unknown as History["replaceState"],
}));

function respond(data: unknown[], meta: Record<string, number>) {
  return Response.json({ data, meta });
}

function mount(content: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
  });
  return render(<QueryClientProvider client={client}>{content}</QueryClientProvider>);
}

function url(search = "") {
  window.history.replaceState(null, "", "/packages" + search);
  nav.notify();
}

function calls() {
  return request.mock.calls.map(([input]) => new URL(String(input), window.location.origin));
}

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("fetch", request);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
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
  history.push = window.history.pushState;
  history.replace = window.history.replaceState;
  window.history.pushState = ((...args: Parameters<History["pushState"]>) => {
    const result = history.push.apply(window.history, args);
    nav.notify();
    return result;
  }) as typeof window.history.pushState;
  window.history.replaceState = ((...args: Parameters<History["replaceState"]>) => {
    const result = history.replace.apply(window.history, args);
    nav.notify();
    return result;
  }) as typeof window.history.replaceState;
  request.mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin);
    if (url.pathname.endsWith("/categories")) return Response.json({ data: [category] });
    if (url.pathname.endsWith("/packages")) {
      const page = Number(url.searchParams.get("page") ?? 1);
      return respond([offer("pkg-1", "Wedding feast", 50000)], {
        page,
        pageSize: 12,
        total: 24,
        totalPages: 3,
      });
    }
    return Response.json({ data: [] });
  });
});

afterEach(() => {
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
  window.history.pushState = history.push;
  window.history.replaceState = history.replace;
  window.history.replaceState(null, "", "/");
  cleanup();
  vi.unstubAllGlobals();
});

test("URL criteria are validated, normalized and serialized deterministically", () => {
  const full = readPackageFilters(
    new URLSearchParams({
      q: "  Wedding  ",
      categoryId: categoryId.toUpperCase(),
      minPriceMinor: "10000",
      maxPriceMinor: "50000",
      sort: "priceAsc",
      page: "3",
      pageSize: "8",
    }),
  );
  expect(full).toEqual({
    q: "Wedding",
    categoryId,
    minPriceMinor: 10000,
    maxPriceMinor: 50000,
    sort: "priceAsc",
    page: 3,
    pageSize: 8,
  });
  expect(packagesHref(full!)).toBe(
    "/packages?q=Wedding&categoryId=" +
      categoryId +
      "&minPriceMinor=10000&maxPriceMinor=50000&sort=priceAsc&page=3&pageSize=8",
  );
  expect(packagesHref(readPackageFilters(new URLSearchParams())!)).toBe("/packages");
  expect(
    packagesHref(
      readPackageFilters(new URLSearchParams("q=Wedding"))!,
      "/dashboard/customer/packages",
    ),
  ).toBe("/dashboard/customer/packages?q=Wedding");
  for (const bad of [
    "sort=cheap",
    "page=0",
    "page=1000001",
    "pageSize=51",
    "minPriceMinor=9007199254740992",
    "minPriceMinor=600&maxPriceMinor=500",
    "q=a&q=b",
    "categoryId=not-an-id",
    "q=%00",
  ]) {
    expect(readPackageFilters(new URLSearchParams(bad)), bad).toBeNull();
  }
  expect(priceMinor("19.99")).toBe(1999);
  expect(priceMinor("0.5")).toBe(50);
  expect(priceMinor("12.")).toBe(1200);
  expect(priceMinor("")).toBeUndefined();
  expect(priceMinor("1.234")).toBeNull();
  expect(priceInput(1999)).toBe("19.99");
  expect(priceInput(50000)).toBe("500");
});

test("combined category, price, search, sort and page filters reach one API request", async () => {
  url(
    "?q=Wedding&categoryId=" +
      categoryId +
      "&minPriceMinor=10000&maxPriceMinor=60000&sort=priceDesc&page=2",
  );
  mount(<Catalogue />);
  expect(await screen.findByRole("article")).toBeTruthy();
  await waitFor(() =>
    expect(calls().some(({ searchParams }) => searchParams.get("sort") === "priceDesc")).toBe(true),
  );
  const packages = calls().find(({ pathname }) => pathname.endsWith("/packages"))!;
  const expectedParams: [string, string][] = [
    ["q", "Wedding"],
    ["categoryId", categoryId],
    ["minPriceMinor", "10000"],
    ["maxPriceMinor", "60000"],
    ["sort", "priceDesc"],
    ["page", "2"],
  ];
  for (const [key, value] of expectedParams) {
    expect(packages.searchParams.get(key), key).toBe(value);
  }
  expect(screen.getByRole("combobox", { name: "Sort by" }).textContent).toContain(
    "Price high to low",
  );
  expect(screen.getByRole("button", { name: "Remove “Wedding”" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Remove Banquet" })).toBeTruthy();
  expect(screen.getByRole("button", { name: /Remove From BDT\s100/ })).toBeTruthy();
  expect(screen.getByRole("button", { name: /Remove Up to BDT\s600/ })).toBeTruthy();
  expect(screen.getByText("24 packages")).toBeTruthy();
  expect(screen.getByText("Page 2 of 3")).toBeTruthy();
});

test("sorting resets pagination and both controls stay synchronized with the URL", async () => {
  url("?sort=priceAsc&page=2");
  mount(<Catalogue />);
  expect(await screen.findByRole("article")).toBeTruthy();
  await waitFor(() =>
    expect(calls().some(({ searchParams }) => searchParams.get("page") === "2")).toBe(true),
  );

  fireEvent.pointerDown(screen.getByRole("combobox", { name: "Sort by" }), {
    button: 0,
    ctrlKey: false,
    pointerType: "mouse",
  });
  fireEvent.click(await screen.findByRole("option", { name: "Price high to low" }));
  await waitFor(() => expect(window.location.search).toBe("?sort=priceDesc"));
  expect(screen.getByRole("combobox", { name: "Sort by" }).textContent).toContain(
    "Price high to low",
  );
  await waitFor(() =>
    expect(
      calls().some(
        ({ searchParams }) =>
          searchParams.get("sort") === "priceDesc" && searchParams.get("page") === "1",
      ),
    ).toBe(true),
  );

  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  await waitFor(() => expect(window.location.search).toBe("?sort=priceDesc&page=2"));
  expect(await screen.findByText("Page 2 of 3")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
  await waitFor(() =>
    expect(
      calls().some(
        ({ searchParams }) =>
          searchParams.get("sort") === "priceDesc" && searchParams.get("page") === "2",
      ),
    ).toBe(true),
  );
});

test("pagination moves through pages without losing filters", async () => {
  url("?q=Wedding&categoryId=" + categoryId);
  mount(<Catalogue />);
  expect(await screen.findByRole("article")).toBeTruthy();
  await waitFor(() => expect(calls().length).toBeGreaterThan(0));
  fireEvent.click(screen.getByRole("button", { name: "Page 3" }));
  await waitFor(() =>
    expect(window.location.search).toBe("?q=Wedding&categoryId=" + categoryId + "&page=3"),
  );
  await waitFor(() =>
    expect(
      calls().some(
        ({ searchParams }) =>
          searchParams.get("page") === "3" && searchParams.get("q") === "Wedding",
      ),
    ).toBe(true),
  );
  expect(await screen.findByText("Page 3 of 3")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
  await waitFor(() =>
    expect(window.location.search).toBe("?q=Wedding&categoryId=" + categoryId + "&page=2"),
  );
});

test("chip removal and full reset restore an unfiltered catalogue", async () => {
  url("?q=Wedding&categoryId=" + categoryId + "&minPriceMinor=10000&sort=priceAsc");
  mount(<Catalogue />);
  expect(await screen.findByRole("article")).toBeTruthy();
  await waitFor(() => expect(calls().length).toBeGreaterThan(0));

  fireEvent.click(screen.getByRole("button", { name: "Remove “Wedding”" }));
  await waitFor(() =>
    expect(window.location.search).toBe(
      "?categoryId=" + categoryId + "&minPriceMinor=10000&sort=priceAsc",
    ),
  );
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "Remove “Wedding”" })).toBeNull(),
  );

  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  await waitFor(() => expect(window.location.search).toBe(""));
  await waitFor(() => expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull());
  expect(screen.getByRole("searchbox", { name: "Search packages by name" })).toHaveProperty(
    "value",
    "",
  );
  expect(screen.getByRole("combobox", { name: "Sort by" }).textContent).toContain(
    "Recently updated",
  );
  await waitFor(() =>
    expect([...calls().at(-1)!.searchParams.keys()].sort()).toEqual(["page", "pageSize"]),
  );
});

test("typing a search debounces before replacing the URL", async () => {
  url();
  mount(<Catalogue />);
  expect(await screen.findByRole("article")).toBeTruthy();
  const search = screen.getByRole("searchbox", { name: "Search packages by name" });
  fireEvent.change(search, { target: { value: "bir" } });
  fireEvent.change(search, { target: { value: "biryani" } });
  expect(window.location.search).toBe("");
  await waitFor(() => expect(window.location.search).toBe("?q=biryani"), { timeout: 1500 });
  await waitFor(() =>
    expect(calls().some(({ searchParams }) => searchParams.get("q") === "biryani")).toBe(true),
  );
});

test("an invalid filter link offers a clean slate without querying the catalogue", async () => {
  url("?sort=cheap&page=2");
  mount(<Catalogue />);
  expect(await screen.findByText("Check your package filters")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Clear filters" }).getAttribute("href")).toBe(
    "/packages",
  );
  expect(calls()).toHaveLength(0);
});

test("resetting an invalid dashboard filter keeps the customer in Explore packages", () => {
  const basePath = "/dashboard/customer/packages";
  window.history.replaceState(null, "", basePath + "?page=0");
  mount(<Catalogue basePath={basePath} />);
  expect(screen.getByRole("link", { name: "Clear filters" }).getAttribute("href")).toBe(basePath);
  expect(calls()).toHaveLength(0);
});

test("the filter form rejects an inverted price range before applying it", async () => {
  const categories = {
    data: [category],
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  } as unknown as import("@tanstack/react-query").UseQueryResult<PublicCategory[]>;
  const apply = vi.fn();
  const reset = vi.fn();
  const { FilterForm } = await import("@/components/catalogue/package-filters");
  const view = render(
    <FilterForm filters={{}} categories={categories} apply={apply} reset={reset} />,
  );
  fireEvent.change(view.container.querySelector('[name="min"]')!, { target: { value: "600" } });
  fireEvent.change(view.container.querySelector('[name="max"]')!, { target: { value: "500" } });
  fireEvent.click(within(view.container).getByRole("button", { name: "Apply filters" }));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(apply).not.toHaveBeenCalled();

  fireEvent.change(view.container.querySelector('[name="max"]')!, { target: { value: "800" } });
  fireEvent.click(within(view.container).getByRole("button", { name: "Apply filters" }));
  expect(apply).toHaveBeenCalledWith({
    categoryId: undefined,
    minPriceMinor: 60000,
    maxPriceMinor: 80000,
  });
});
