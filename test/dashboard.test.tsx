import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import RoleLayout from "@/app/dashboard/[role]/layout";
import DashboardSection from "@/app/dashboard/[role]/[section]/page";
import DashboardIndex from "@/app/dashboard/page";
import { DashboardGuard } from "@/components/auth/dashboard-guard";
import { AnalyticsDashboard } from "@/components/dashboard/analytics-dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ManagerPackages } from "@/components/dashboard/manager-packages";
import {
  ManagerBookingRequests,
  ManagerConfirmedEvents,
} from "@/components/dashboard/manager-bookings";
import { DashboardWelcome } from "@/components/auth/dashboard-welcome";

const mocks = vi.hoisted(() => {
  // Better Auth captures the transport when the client is created. Exercise
  // the real JWT plugin while controlling session timing independently.
  const http = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", http);
  return { http, viewer: vi.fn(), server: vi.fn(), replace: vi.fn() };
});
const notificationMocks = vi.hoisted(() => ({
  get: vi.fn(),
  markRead: vi.fn(),
}));

vi.mock("@/lib/auth-client", async (original) => ({
  ...(await original<typeof import("@/lib/auth-client")>()),
  useViewer: mocks.viewer,
}));
vi.mock("@/lib/notifications", () => ({
  getNotifications: notificationMocks.get,
  markNotificationRead: notificationMocks.markRead,
}));
vi.mock("@/lib/server-viewer", () => ({ serverViewer: mocks.server }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  usePathname: () => "/dashboard/customer/bookings",
  notFound: () => {
    throw new Error("Not found");
  },
  redirect: (href: string) => {
    throw new Error(href);
  },
}));

const user = { id: "one", name: "Mira", email: "mira@example.test" };
const viewer = { user, role: "Customer" };
const account = { ...viewer, active: true, profileId: "profile-one" };
const session = { pending: false, refetching: false, error: null, viewer };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.http);
  mocks.viewer.mockReturnValue(session);
  notificationMocks.get.mockResolvedValue({
    data: [],
    meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 },
  });
  notificationMocks.markRead.mockResolvedValue({ id: "notice-1", readAt: "2027-01-01" });
});
afterEach(cleanup);

function dashboard() {
  const client = new QueryClient();
  const tree = () => (
    <QueryClientProvider client={client}>
      <DashboardGuard userId={user.id} role="Customer">
        <DashboardWelcome />
      </DashboardGuard>
    </QueryClientProvider>
  );
  const result = render(tree());
  return () => result.rerender(tree());
}

test("Better Auth restores a delayed session and removes private content after sign-out", async () => {
  const { authClient, useViewer } =
    await vi.importActual<typeof import("@/lib/auth-client")>("@/lib/auth-client");
  mocks.viewer.mockImplementation(useViewer);
  const restored = Promise.withResolvers<Response>();
  mocks.http
    .mockReturnValueOnce(restored.promise)
    .mockResolvedValueOnce(Response.json({ token: "issued" }))
    .mockResolvedValueOnce(Response.json({ data: account }))
    .mockResolvedValueOnce(Response.json({ success: true }))
    .mockResolvedValueOnce(Response.json(null));

  dashboard();
  await waitFor(() => expect(mocks.http).toHaveBeenCalledOnce());
  expect(String(mocks.http.mock.calls[0]?.[0])).toMatch(/\/api\/auth\/get-session$/);
  expect(screen.queryByText(/Welcome/)).toBeNull();
  expect(mocks.replace).not.toHaveBeenCalled();
  restored.resolve(
    Response.json({
      ...viewer,
      session: { expiresAt: new Date(Date.now() + 60000).toISOString() },
    }),
  );
  expect(await screen.findByText("Welcome, Mira")).toBeTruthy();
  expect(mocks.replace).not.toHaveBeenCalled();

  await act(async () => {
    await authClient.signOut();
  });
  await waitFor(() =>
    expect(mocks.replace).toHaveBeenCalledWith(
      "/login?returnTo=%2Fdashboard%2Fcustomer%2Fbookings",
    ),
  );
  expect(screen.queryByText(/Welcome/)).toBeNull();
});

test("the layout waits for restoration, then checks the current account with a bearer JWT", async () => {
  const response = Promise.withResolvers<Response>();
  mocks.http
    .mockResolvedValueOnce(Response.json({ token: "issued" }))
    .mockReturnValueOnce(response.promise);
  mocks.viewer.mockReturnValue({ ...session, pending: true, viewer: null });
  const update = dashboard();
  expect(screen.getByRole("status").textContent).toContain("Checking");
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(mocks.http).not.toHaveBeenCalled();

  mocks.viewer.mockReturnValue({
    ...session,
    refetching: true,
    viewer: { ...viewer, role: "Admin" },
  });
  update();
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(mocks.http).not.toHaveBeenCalled();
  mocks.viewer.mockReturnValue(session);
  update();
  await waitFor(() => expect(mocks.http).toHaveBeenCalledTimes(2));
  const [tokenUrl, tokenInit] = mocks.http.mock.calls[0]!;
  expect(String(tokenUrl)).toMatch(/\/api\/auth\/token$/);
  expect(tokenInit).toMatchObject({ method: "GET", credentials: "include", cache: "no-store" });
  expect(mocks.http).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/api\/v1\/me$/),
    expect.objectContaining({
      headers: { Authorization: "Bearer issued" },
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
    }),
  );
  expect(screen.queryByText(/Welcome/)).toBeNull();
  response.resolve(Response.json({ data: account }));
  expect(await screen.findByText("Welcome, Mira")).toBeTruthy();
  expect(mocks.replace).not.toHaveBeenCalled();

  mocks.viewer.mockReturnValue({ ...session, viewer: null });
  update();
  expect(screen.queryByText(/Welcome/)).toBeNull();
  expect(mocks.replace).toHaveBeenCalledWith("/login?returnTo=%2Fdashboard%2Fcustomer%2Fbookings");
});

test("a cached role cannot redirect the user away from the current dashboard", async () => {
  mocks.viewer.mockReturnValue({ ...session, viewer: { ...viewer, role: "Admin" } });
  mocks.http
    .mockResolvedValueOnce(Response.json({ token: "issued" }))
    .mockResolvedValueOnce(Response.json({ data: account }));
  dashboard();
  expect(await screen.findByText("Welcome, Mira")).toBeTruthy();
  expect(mocks.replace).not.toHaveBeenCalled();
});

test("session and account refreshes hide a draft until the same account is verified", async () => {
  const refreshed = Promise.withResolvers<Response>();
  mocks.http
    .mockResolvedValueOnce(Response.json({ token: "issued" }))
    .mockResolvedValueOnce(Response.json({ data: account }))
    .mockResolvedValueOnce(Response.json({ token: "renewed" }))
    .mockReturnValueOnce(refreshed.promise);
  const client = new QueryClient();
  const tree = () => (
    <QueryClientProvider client={client}>
      <DashboardGuard userId={user.id} role="Customer">
        <input aria-label="Draft" />
      </DashboardGuard>
    </QueryClientProvider>
  );
  const view = render(tree());
  fireEvent.change(await screen.findByRole("textbox"), { target: { value: "Unsaved changes" } });

  mocks.viewer.mockReturnValue({ ...session, refetching: true });
  view.rerender(tree());
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(mocks.http).toHaveBeenCalledTimes(2);
  mocks.viewer.mockReturnValue(session);
  view.rerender(tree());
  await waitFor(() => expect(mocks.http).toHaveBeenCalledTimes(4));
  expect(screen.queryByRole("textbox")).toBeNull();
  refreshed.resolve(Response.json({ data: account }));
  expect(((await screen.findByRole("textbox")) as HTMLInputElement).value).toBe("Unsaved changes");

  mocks.viewer.mockReturnValue({ ...session, viewer: { ...viewer, user: { ...user, id: "two" } } });
  view.rerender(tree());
  expect(screen.queryByDisplayValue("Unsaved changes")).toBeNull();
  expect(screen.getByRole("alert")).toBeTruthy();
});

test("a confirmed role change redirects without showing the old dashboard", async () => {
  mocks.http
    .mockResolvedValueOnce(Response.json({ token: "issued" }))
    .mockResolvedValueOnce(Response.json({ data: { ...account, role: "Manager" } }));
  dashboard();
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/dashboard/manager"));
  expect(screen.queryByText(/Welcome/)).toBeNull();
});

test("a protected read renews once on 401 and uses the replacement token", async () => {
  mocks.http
    .mockResolvedValueOnce(Response.json({ token: "first" }))
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ token: "second" }))
    .mockResolvedValueOnce(Response.json({ data: account }));
  dashboard();
  expect(await screen.findByText("Welcome, Mira")).toBeTruthy();
  expect(mocks.http).toHaveBeenCalledTimes(4);
  expect(mocks.http.mock.calls[3]?.[1]?.headers).toEqual({ Authorization: "Bearer second" });
  expect(mocks.replace).not.toHaveBeenCalled();
});

test("repeated API rejection with a live session stops at one retry", async () => {
  for (let i = 0; i < 2; i++) {
    mocks.http
      .mockResolvedValueOnce(Response.json({ token: "issued" }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
  }
  dashboard();
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(mocks.http).toHaveBeenCalledTimes(4);
  expect(mocks.replace).not.toHaveBeenCalled();
});

test.each([403, 503])(
  "an HTTP %i during token issuance fails closed without a login loop",
  async (status) => {
    mocks.http.mockResolvedValueOnce(Response.json({ message: "internal" }, { status }));
    dashboard();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(status === 403 ? "unavailable" : "try again");
    expect(screen.queryByText(/Welcome/)).toBeNull();
    expect(mocks.http).toHaveBeenCalledOnce();
    expect(mocks.replace).not.toHaveBeenCalled();
  },
);

test("an account switch during the request cannot expose another user's data", async () => {
  mocks.http
    .mockResolvedValueOnce(Response.json({ token: "issued" }))
    .mockResolvedValueOnce(Response.json({ data: { ...account, user: { ...user, id: "two" } } }));
  dashboard();
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByText(/Welcome/)).toBeNull();
  expect(mocks.replace).not.toHaveBeenCalled();
});

test("server layouts validate role paths and wait for a definitive session before redirecting", async () => {
  const layout = (role: string) =>
    RoleLayout({ params: Promise.resolve({ role }), children: "Private" });
  await expect(layout("unknown")).rejects.toThrow("Not found");
  expect(mocks.server).not.toHaveBeenCalled();
  const restored = Promise.withResolvers<unknown>();
  mocks.server.mockReturnValueOnce(restored.promise);
  const result = layout("customer");
  restored.resolve({ status: "authenticated", role: "Customer", userId: "one" });
  expect((await result).type).toBe(DashboardGuard);
  mocks.server.mockResolvedValue({ status: "guest" });
  await expect(layout("manager")).rejects.toThrow("/login?returnTo=%2Fdashboard%2Fmanager");
  mocks.server.mockResolvedValue({ status: "authenticated", role: "Admin", userId: "two" });
  await expect(layout("customer")).rejects.toThrow("/dashboard/admin");
  await expect(DashboardIndex()).rejects.toThrow("/dashboard/admin");
  mocks.server.mockResolvedValue({ status: "unavailable" });
  render(await layout("customer"));
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(screen.queryByText("Private")).toBeNull();
});

test("dashboard sections resolve only for the role that owns the navigation item", async () => {
  const page = await DashboardSection({
    params: Promise.resolve({ role: "manager", section: "calendar" }),
  });
  expect(page.type).toBe(ManagerConfirmedEvents);
  const requests = await DashboardSection({
    params: Promise.resolve({ role: "manager", section: "bookings" }),
  });
  expect(requests.type).toBe(ManagerBookingRequests);

  const packages = await DashboardSection({
    params: Promise.resolve({ role: "manager", section: "packages" }),
  });
  expect(packages.type).toBe(ManagerPackages);
  const analytics = await DashboardSection({
    params: Promise.resolve({ role: "admin", section: "analytics" }),
  });
  expect(analytics.type).toBe(AnalyticsDashboard);
  expect(analytics.props.detailed).toBe(true);
  await expect(
    DashboardSection({ params: Promise.resolve({ role: "manager", section: "analytics" }) }),
  ).rejects.toThrow("Not found");
  await expect(
    DashboardSection({ params: Promise.resolve({ role: "manager", section: "menu" }) }),
  ).rejects.toThrow("Not found");

  await expect(
    DashboardSection({ params: Promise.resolve({ role: "customer", section: "categories" }) }),
  ).rejects.toThrow("Not found");
  await expect(
    DashboardSection({ params: Promise.resolve({ role: "admin", section: "unknown" }) }),
  ).rejects.toThrow("Not found");
});

test("the verified customer shell exposes notifications and a mobile drawer", async () => {
  notificationMocks.get.mockResolvedValue({
    data: [
      {
        id: "notice-1",
        bookingId: "booking-1",
        type: "booking.accepted",
        summary: "Your catering request was accepted.",
        createdAt: "2027-01-01T10:00:00.000Z",
        readAt: null,
      },
    ],
    meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 },
  });
  mocks.http
    .mockResolvedValueOnce(Response.json({ token: "issued" }))
    .mockResolvedValueOnce(Response.json({ data: account }));
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <DashboardGuard userId={user.id} role="Customer">
        <DashboardShell>
          <DashboardWelcome />
        </DashboardShell>
      </DashboardGuard>
    </QueryClientProvider>,
  );

  expect(await screen.findByText("Welcome, Mira")).toBeTruthy();
  const sidebar = screen.getByRole("complementary", { name: "Customer workspace navigation" });
  expect(within(sidebar).getByRole("link", { name: "My bookings" })).toBeTruthy();
  expect(within(sidebar).queryByRole("link", { name: "Categories" })).toBeNull();

  const notifications = screen.getByRole("button", { name: /Notifications/ });
  notifications.focus();
  fireEvent.keyDown(notifications, { key: "ArrowDown" });
  expect(await screen.findByText("Your catering request was accepted.")).toBeTruthy();
  fireEvent.click(screen.getByRole("menuitem", { name: /unread\. Select to mark as read/ }));
  await waitFor(() => expect(notificationMocks.markRead).toHaveBeenCalledWith("notice-1"));
  fireEvent.click(screen.getByRole("button", { name: "Open dashboard navigation" }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
});
