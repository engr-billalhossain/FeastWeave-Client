import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Gallery } from "@/app/dev/design-system/_components/gallery";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { usePrefersReducedMotion } from "@/components/ui/motion";

vi.mock("next/image", () => ({ default: () => null }));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
});
afterEach(cleanup);

test("buttons default to non-submit, expose busy state and compose with a native link", () => {
  const action = vi.fn();
  render(
    <>
      <Button loading onClick={action}>
        Saving
      </Button>
      <Button asChild variant="outline">
        <a href="/packages">Packages</a>
      </Button>
    </>,
  );
  const button = screen.getByRole("button", { name: "Saving" });
  expect(button.getAttribute("type")).toBe("button");
  expect(button.getAttribute("aria-busy")).toBe("true");
  fireEvent.click(button);
  expect(action).not.toHaveBeenCalled();
  expect(screen.getByRole("link").getAttribute("href")).toBe("/packages");
});

test("labels, hints and validation errors describe the same control", () => {
  render(
    <Field label="Venue" description="Include the street." error="Venue is required.">
      <Input id="venue" required />
    </Field>,
  );
  const input = screen.getByRole("textbox", { name: /Venue/ });
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")).toBe("venue-hint venue-error");
  expect(screen.getByRole("alert").id).toBe("venue-error");
});

test.each([
  ["Book now", "Booking preview"],
  ["View menu", "Royal Wedding Feast"],
  ["Show code for Buttons", "Buttons"],
])("%s contains keyboard focus and returns it after Escape", async (triggerName, title) => {
  render(<Gallery />);
  const trigger = screen.getByRole("button", { name: triggerName });
  trigger.focus();
  fireEvent.click(trigger);
  const panel = await screen.findByRole("dialog", { name: title });
  const close = within(panel).getByRole("button", { name: "Close" });
  await waitFor(() => expect(document.activeElement).toBe(close));
  fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
  expect(document.activeElement).not.toBe(close);
  expect(panel.contains(document.activeElement)).toBe(true);
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(trigger));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("filter and shortcut search can recover from an empty result without losing input", () => {
  render(<Gallery />);
  const guests = screen.getByRole("spinbutton", { name: "Number of guests" });
  fireEvent.change(guests, { target: { value: "49" } });
  expect(guests.getAttribute("aria-invalid")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Add one guest" }));
  expect(guests.getAttribute("aria-invalid")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Actions" }));
  expect(screen.queryByRole("spinbutton")).toBeNull();
  fireEvent.keyDown(document, { key: "/" });
  const search = screen.getByRole("searchbox");
  expect(document.activeElement).toBe(search);
  fireEvent.change(search, { target: { value: "table" } });
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(screen.getByRole<HTMLInputElement>("spinbutton").value).toBe("50");
  const region = screen.getByRole("region", { name: "Example bookings" });
  expect(region.tabIndex).toBe(0);
  expect(within(region).getByRole("table")).toBeTruthy();
});

test("booking preview uses the current guest count and blocks invalid submissions", () => {
  render(<Gallery />);
  const guests = screen.getByRole("spinbutton", { name: "Number of guests" });
  const open = screen.getByRole("button", { name: "Book now" });
  fireEvent.change(guests, { target: { value: "75" } });
  fireEvent.click(open);
  const preview = within(screen.getByRole("dialog"));
  expect(preview.getByText("BDT 63,750")).toBeTruthy();
  fireEvent.click(preview.getByRole("button", { name: "Cancel" }));
  fireEvent.change(guests, { target: { value: "49" } });
  fireEvent.click(open);
  const invalid = within(screen.getByRole("dialog"));
  expect(invalid.getByRole<HTMLButtonElement>("button", { name: "Confirm preview" }).disabled).toBe(
    true,
  );
  expect(invalid.queryByText("Estimated total")).toBeNull();
});

test("the mobile filter drawer updates the gallery and restores focus", async () => {
  render(<Gallery />);
  const trigger = screen.getByRole("button", { name: "Filter components" });
  trigger.focus();
  fireEvent.click(trigger);
  const panel = await screen.findByRole("dialog", { name: "Filter components" });
  fireEvent.click(within(panel).getByRole("button", { name: "Feedback" }));
  await waitFor(() => expect(document.activeElement).toBe(trigger));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("heading", { name: "Skeletons" })).toBeTruthy();
  expect(screen.queryByRole("spinbutton")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Clear Feedback filter" }));
  expect(screen.getByRole("spinbutton")).toBeTruthy();
});

test("changing the device preference updates mounted motion settings", () => {
  const preference = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", () => preference);
  const { result } = renderHook(usePrefersReducedMotion);
  expect(result.current).toBe(false);
  act(() => {
    preference.matches = true;
    preference.dispatchEvent(new Event("change"));
  });
  expect(result.current).toBe(true);
});
