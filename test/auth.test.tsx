import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render as renderUI, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, test, vi, expect } from "vitest";
import { toast } from "sonner";
import { AuthForm } from "@/components/auth/auth-form";
import { DashboardGuard } from "@/components/auth/dashboard-guard";
import { ForgotPasswordForm, ResetPasswordForm } from "@/components/auth/password-recovery";
import { afterAuth, authPath, safeReturnPath } from "@/lib/auth";

const auth = vi.hoisted(() => ({
  signup: vi.fn(),
  login: vi.fn(),
  google: vi.fn(),
  refetch: vi.fn(),
  token: vi.fn(),
  replace: vi.fn(),
  session: vi.fn(),
  requestReset: vi.fn(),
  reset: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: auth.replace }),
  usePathname: () => "/dashboard/customer",
}));
vi.mock("@/lib/auth-client", () => ({
  useViewer: auth.session,
  authClient: {
    token: auth.token,
    signIn: { email: auth.login, social: auth.google },
    signUp: { email: auth.signup },
    requestPasswordReset: auth.requestReset,
    resetPassword: auth.reset,
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function render(ui: ReactElement) {
  const client = new QueryClient();
  return renderUI(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  auth.session.mockReturnValue({
    viewer: null,
    pending: false,
    error: null,
    refetch: auth.refetch,
  });
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

test("login waits for session refresh and the dashboard reuses the verified account", async () => {
  const user = { id: "one", name: "Mira", email: "mira@example.test" };
  auth.session.mockReturnValue({ viewer: { user, role: "Admin" }, refetching: true });
  const { rerender } = render(<AuthForm mode="login" />);
  expect(auth.replace).not.toHaveBeenCalled();
  expect(auth.token).not.toHaveBeenCalled();
  const me = vi
    .fn()
    .mockResolvedValue(
      Response.json({ data: { user, role: "Customer", active: true, profileId: "profile" } }),
    );
  vi.stubGlobal("fetch", me);
  auth.token.mockResolvedValue({ data: { token: "issued" } });
  auth.session.mockReturnValue({ viewer: { user, role: "Customer" }, refetching: false });
  rerender(<AuthForm mode="login" />);
  expect(auth.token).toHaveBeenCalledOnce();
  expect(auth.replace).toHaveBeenCalledWith("/dashboard/customer");
  await waitFor(() => expect(me).toHaveBeenCalledOnce());
  rerender(
    <DashboardGuard userId={user.id} role="Customer">
      Private dashboard
    </DashboardGuard>,
  );
  expect(await screen.findByText("Private dashboard")).toBeTruthy();
  expect(me).toHaveBeenCalledOnce();
});

test("an unavailable session service does not blame the user's cookies", () => {
  auth.session.mockReturnValue({ viewer: null, pending: false, error: { status: 503 } });
  render(<AuthForm mode="login" />);
  expect(screen.getByRole("alert").textContent).toContain("temporarily unavailable");
  expect(auth.replace).not.toHaveBeenCalled();
});

test("returning to a public destination skips the dashboard account request", () => {
  auth.session.mockReturnValue({ viewer: { user: { id: "one" }, role: "Customer" } });
  render(<AuthForm mode="login" returnTo="/packages" />);
  expect(auth.replace).toHaveBeenCalledWith("/packages");
  expect(auth.token).not.toHaveBeenCalled();
});

test("only local permitted destinations survive login and account switching", () => {
  for (const path of [
    "https://other.example",
    "//other.example",
    "/\\other.example",
    "/dashboard/Customer/..",
    "/login",
    "/api/auth/sign-out",
    "/packages/%2e%2e",
    "/%2Fhost",
    "/contact\n//other.example",
    "javascript:alert(1)",
    ["/", "/packages"],
  ]) {
    expect(safeReturnPath(path)).toBeUndefined();
  }
  expect(afterAuth("/dashboard/manager", "Customer")).toBe("/dashboard/customer");
  expect(afterAuth("/book/one", "Admin")).toBe("/dashboard/admin");
  expect(afterAuth("/dashboard/manager/events", "Manager")).toBe("/dashboard/manager/events");
  expect(afterAuth("/book/one", "Customer")).toBe("/book/one");
  expect(afterAuth("/packages?q=rice%20dish#results", "Customer")).toBe(
    "/packages?q=rice%20dish#results",
  );
  expect(authPath("/register", "/about")).toBe("/register?returnTo=%2Fabout");
});

function enter(field: string, value: string) {
  const input = document.querySelector(`input[name="${field}"]`)!;
  fireEvent.change(input, { target: { value } });
}

test("login leads to recovery, which validates and normalizes the address without revealing membership", async () => {
  const { unmount } = render(<AuthForm mode="login" />);
  expect(screen.getByRole("link", { name: "Forgot password?" }).getAttribute("href")).toBe(
    "/forgot-password",
  );
  unmount();
  auth.requestReset
    .mockResolvedValueOnce({ error: null })
    .mockResolvedValueOnce({ error: { status: 503, message: "private details" } });
  render(<ForgotPasswordForm />);
  const send = () => fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
  enter("email", "missing-domain");
  send();
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(auth.requestReset).not.toHaveBeenCalled();
  enter("email", "MIRA@example.test");
  send();
  expect(await screen.findByText(/If an account exists/)).toBeTruthy();
  expect(auth.requestReset).toHaveBeenCalledWith({ email: "mira@example.test" });
  fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
  enter("email", "mira@example.test");
  send();
  expect((await screen.findByRole("alert")).textContent).toContain("temporarily unavailable");
  expect(screen.queryByText(/private details/)).toBeNull();
});

const token = "exampleResetTokenForTest";
test("password reset checks the confirmation and clears the token after success", async () => {
  window.history.replaceState(null, "", "/reset-password#token=" + token);
  auth.reset.mockResolvedValue({ error: null });
  render(<ResetPasswordForm />);
  const submit = screen.getByRole("button", { name: "Update password" });
  enter("password", "a new password");
  enter("confirmPassword", "other password");
  fireEvent.click(submit);
  expect(await screen.findByText("Passwords don’t match.")).toBeTruthy();
  expect(auth.reset).not.toHaveBeenCalled();
  enter("confirmPassword", "a new password");
  fireEvent.click(submit);
  expect(await screen.findByText("Password updated")).toBeTruthy();
  expect(auth.reset).toHaveBeenCalledWith({ token, newPassword: "a new password" });
  expect(window.location.hash).toBe("");
  expect(auth.refetch).toHaveBeenCalledOnce();
  expect(screen.getByRole("link", { name: /Back to sign in/ }).getAttribute("href")).toBe("/login");
});

test("missing, incomplete or expired reset links offer a fresh request", async () => {
  const missing = render(<ResetPasswordForm />);
  expect(screen.queryByRole("button", { name: "Update password" })).toBeNull();
  expect(screen.getByRole("link", { name: "Request a new link" }).getAttribute("href")).toBe(
    "/forgot-password",
  );
  missing.unmount();
  window.history.replaceState(null, "", "/reset-password#token=" + token);
  auth.reset.mockResolvedValue({ error: { code: "INVALID_TOKEN" } });
  render(<ResetPasswordForm />);
  enter("password", "a new password");
  enter("confirmPassword", "a new password");
  fireEvent.click(screen.getByRole("button", { name: "Update password" }));
  expect(await screen.findByText(/expired or already used/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Update password" })).toBeNull();
});

test("registration validates the confirmation and only sends normalized identity fields", async () => {
  auth.signup.mockResolvedValue({ error: null });
  render(<AuthForm mode="register" returnTo="/packages" />);
  const submit = screen.getByRole("button", { name: "Create account" });
  enter("name", "   Mira Hasan ");
  enter("email", "MIRA@example.test");
  enter("password", "a long password");
  enter("confirmPassword", "different");
  fireEvent.click(submit);
  expect(await screen.findByText("Passwords don’t match.")).toBeTruthy();
  expect(auth.signup).not.toHaveBeenCalled();
  enter("confirmPassword", "a long password");
  fireEvent.click(submit);
  await waitFor(() => expect(auth.refetch).toHaveBeenCalledOnce());
  expect(auth.signup).toHaveBeenCalledWith(
    { email: "mira@example.test", name: "Mira Hasan", password: "a long password" },
    { disableSignal: true },
  );
  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(
    "/login?returnTo=%2Fpackages",
  );
});

test("a successful login without a readable session offers a retry and never announces success", async () => {
  auth.login.mockResolvedValue({ error: null });
  render(<AuthForm mode="login" />);
  enter("email", "mira@example.test");
  enter("password", "a long password");
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect((await screen.findByRole("alert")).textContent).toContain("cookies");
  expect(auth.login).toHaveBeenCalledWith(
    { email: "mira@example.test", password: "a long password", rememberMe: true },
    { disableSignal: true },
  );
  expect(auth.refetch).toHaveBeenCalledOnce();
  expect(toast.success).not.toHaveBeenCalled();
  expect(auth.replace).not.toHaveBeenCalled();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Sign in" }).disabled).toBe(false);
});

test("password visibility, pending buttons and safe failure feedback", async () => {
  const pending = Promise.withResolvers<{
    error: { code: string; status: number; message: string };
  }>();
  auth.login.mockReturnValue(pending.promise);
  render(<AuthForm mode="login" />);
  enter("email", "mira@example.test");
  enter("password", "wrong value");
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(document.querySelector('input[name="password"]')?.getAttribute("type")).toBe("text");
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await waitFor(() => expect(auth.login).toHaveBeenCalledOnce());
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Continue with Google" }).disabled,
  ).toBe(true);
  pending.resolve({
    error: {
      code: "INVALID_EMAIL_OR_PASSWORD",
      status: 401,
      message: "Do not show internal error",
    },
  });
  expect((await screen.findByRole("alert")).textContent).toContain("incorrect");
  expect(screen.queryByText(/Do not show/)).toBeNull();
  expect(auth.replace).not.toHaveBeenCalled();
});

test("Google uses same-origin callbacks and cancellation leaves a retry available", async () => {
  auth.google.mockResolvedValue({ error: { code: "GOOGLE_UNAVAILABLE", status: 503 } });
  render(<AuthForm mode="register" oauthError="access_denied" returnTo="/contact#partners" />);
  expect(screen.getByRole("alert").textContent).toContain("cancelled");
  fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("use email"));
  const url = window.location.origin + "/register?returnTo=%2Fcontact%23partners";
  expect(auth.google).toHaveBeenCalledWith({
    provider: "google",
    callbackURL: url,
    errorCallbackURL: url,
  });
});
