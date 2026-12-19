import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { toast } from "sonner";

import { PublicNavbar } from "@/components/public/navbar";
import { PublicFooter } from "@/components/public/footer";
import { navigationSession, type NavigationSession, type Role } from "@/lib/navigation-session";
import { currentLink } from "@/lib/public-site";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/packages/123",
  useRouter: () => ({ refresh }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const identity = { user: { name: "Ali Hasan", email: "ali@example.test", image: null } };
function account(role: Role, signOut = vi.fn().mockResolvedValue({ error: null })) {
  return navigationSession({ isPending: false, data: identity }, role, signOut);
}

function navbar(session?: NavigationSession) {
  const queries = new QueryClient();
  render(
    <QueryClientProvider client={queries}>
      <PublicNavbar session={session} />
    </QueryClientProvider>,
  );
  return queries;
}

test("guest navigation highlights a nested package, never a similarly named route", () => {
  navbar();
  const navigation = within(screen.getByRole("navigation", { name: "Main" }));
  expect(navigation.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    "/",
    "/packages",
    "/about",
    "/contact",
  ]);
  expect(
    navigation.getByRole("link", { name: "Catering Services" }).getAttribute("aria-current"),
  ).toBe("location");
  expect(navigation.getByRole("link", { name: "Home" }).hasAttribute("aria-current")).toBe(false);
  expect(currentLink("/", "/")).toBe("page");
  expect(currentLink("/packages-old", "/packages")).toBeUndefined();
  expect(screen.getByRole("link", { name: "FeastWeave" }).getAttribute("href")).toBe("/");
  expect(screen.getByRole("link", { name: "Login" }).getAttribute("href")).toBe("/login");
  expect(screen.getByRole("link", { name: "Register" }).getAttribute("href")).toBe("/register");
});

test("pending identity or role hides guest and signed-in controls", () => {
  const signOut = vi.fn();
  const pending = navigationSession({ isPending: true, data: null }, undefined, signOut);
  expect(navigationSession({ isPending: false, data: identity }, undefined, signOut)).toEqual(
    pending,
  );
  expect(navigationSession({ isPending: false, data: null }, "Admin", signOut)).toEqual({
    status: "guest",
  });
  navbar(pending);
  expect(screen.getByRole("status").textContent).toContain("Loading account");
  expect(screen.queryByText("Login")).toBeNull();
  expect(screen.queryByText("Dashboard")).toBeNull();
  expect(screen.queryByRole("button", { name: /Profile/ })).toBeNull();
});

test.each(["Customer", "Manager", "Admin"] as const)(
  "the %s menu exposes only its own dashboard and logout",
  async (role) => {
    navbar(account(role));
    expect(screen.queryByText("Register")).toBeNull();
    const trigger = screen.getByRole("button", { name: "Profile menu for Ali Hasan" });
    expect(trigger.textContent).toContain("AH");
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const menu = within(await screen.findByRole("menu"));
    expect(menu.getByRole("menuitem", { name: "Dashboard" }).getAttribute("href")).toBe(
      "/dashboard/" + role.toLowerCase(),
    );
    expect(menu.getByRole("menuitem", { name: "Logout" })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  },
);

test("the drawer supports Escape and logout only clears private data after confirmed success", async () => {
  const signOut = vi
    .fn()
    .mockResolvedValueOnce({ error: { message: "unavailable" } })
    .mockResolvedValueOnce({ error: null });
  const queries = navbar(account("Manager", signOut));
  queries.setQueryData(["private"], "cached");
  const trigger = screen.getByRole("button", { name: "Open navigation" });
  trigger.focus();
  fireEvent.click(trigger);
  const drawer = await screen.findByRole("dialog", { name: "Navigation" });
  expect(within(drawer).getByRole("link", { name: "Dashboard" }).getAttribute("href")).toBe(
    "/dashboard/manager",
  );
  expect(
    within(drawer).getByRole("navigation", { name: "Mobile" }).querySelectorAll("a"),
  ).toHaveLength(4);
  const logout = within(drawer).getByRole("button", { name: "Logout" });
  fireEvent.click(logout);
  await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
  expect(queries.getQueryData(["private"])).toBe("cached");
  expect(refresh).not.toHaveBeenCalled();
  fireEvent.click(logout);
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(queries.getQueryData(["private"])).toBeUndefined();
  fireEvent.keyDown(drawer, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});

test("footer has usable contact channels, social destinations and inactive signup", () => {
  render(<PublicFooter />);
  const footer = within(screen.getByRole("contentinfo"));
  const href = (name: string) => footer.getByRole("link", { name }).getAttribute("href");
  expect(href("info.billalhossain001@gmail.com")).toBe("mailto:info.billalhossain001@gmail.com");
  expect(href("+880 1846 918599")).toBe("tel:+8801846918599");
  expect(href("Facebook")).toBe("https://www.facebook.com/");
  expect(href("LinkedIn")).toBe("https://www.linkedin.com/in/engr-billalhossain/");
  const share = new URL(href("Share FeastWeave on X")!);
  expect(share.hostname).toBe("x.com");
  expect(share.searchParams.get("url")).toBe(window.location.origin + "/");
  expect(footer.getByRole<HTMLInputElement>("textbox").disabled).toBe(true);
  expect(
    footer.getByRole<HTMLButtonElement>("button", { name: "Subscribe to newsletter" }).disabled,
  ).toBe(true);
  expect(footer.getByText("Subscriptions coming soon")).toBeTruthy();
});
