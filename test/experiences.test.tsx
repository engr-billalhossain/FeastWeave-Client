import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import Unauthorized from "@/app/unauthorized";
import NotFound from "@/app/not-found";
import ErrorState from "@/app/error";

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("the custom 404 explains the problem and offers a way back", () => {
  render(<NotFound />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("left the table");
  expect(screen.getByRole("link", { name: "Return home" }).getAttribute("href")).toBe("/");
  expect(screen.getByRole("link", { name: "Browse catering services" }).getAttribute("href")).toBe(
    "/packages",
  );
});

test("the unauthorized state hides private details and points to sign-in", () => {
  render(<Unauthorized />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("reserved");
  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  expect(screen.getByRole("link", { name: "Return home" }).getAttribute("href")).toBe("/");
});

test("the error state retries and keeps a return-home action", () => {
  const retry = vi.fn();
  render(<ErrorState error={new Error("server failure")} retry={retry} />);
  fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
  expect(retry).toHaveBeenCalledOnce();
  expect(screen.getByRole("link", { name: "Return home" }).getAttribute("href")).toBe("/");
});
