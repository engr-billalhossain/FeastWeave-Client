import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Providers } from "@/app/providers";
import { HealthPanel } from "@/components/health-panel";
import { healthUrl } from "@/lib/health";

beforeEach(() => {
  // jsdom has no layout or device preferences.
  vi.stubGlobal(
    "ResizeObserver",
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
});

afterEach(cleanup);

function renderPanel() {
  const request = vi.fn(async () => Response.json({ data: { status: "ok" } }));
  vi.stubGlobal("fetch", request);
  render(
    <Providers>
      <HealthPanel />
    </Providers>,
  );
  return request;
}

test("a manual check adds a second measured response to the history", async () => {
  const request = renderPanel();
  await screen.findByText("API online");
  expect(request).toHaveBeenCalledWith(healthUrl, expect.objectContaining({ cache: "no-store" }));
  fireEvent.click(screen.getByRole("button", { name: "Check now" }));
  await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(3));
  expect(request).toHaveBeenCalledTimes(2);
});

test("a malformed success response reports an outage and a retry can recover", async () => {
  const request = renderPanel();
  await screen.findByText("API online");
  request.mockResolvedValueOnce(Response.json({ status: "ok" }));
  const check = screen.getByRole("button", { name: "Check now" });
  fireEvent.click(check);
  await screen.findByText("API unavailable");
  fireEvent.click(check);
  await screen.findByText("API online");
  expect(request).toHaveBeenCalledTimes(3);
});

test("the refresh form rejects invalid intervals and confirms a valid change", async () => {
  renderPanel();
  await screen.findByText("API online");
  const input = screen.getByRole("spinbutton", { name: "Check every" });
  const apply = screen.getByRole("button", { name: "Apply" });

  fireEvent.change(input, { target: { value: "4" } });
  fireEvent.click(apply);
  await screen.findByText("Enter a whole number from 5 to 300.");
  expect(input.getAttribute("aria-invalid")).toBe("true");

  fireEvent.change(input, { target: { value: "15" } });
  fireEvent.click(apply);
  await screen.findByText("Checking every 15 seconds.");
  expect(input.getAttribute("aria-invalid")).toBe("false");
});
