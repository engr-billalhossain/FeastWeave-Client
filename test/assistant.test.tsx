import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { CateringAssistant } from "@/components/assistant/catering-assistant";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

const packageId = "672400000000000000000001";
const packageCard = {
  id: packageId,
  name: "Wedding feast",
  category: "Banquet",
  summary: "Kacchi biryani with cucumber salad",
  cover: null,
  minGuests: 10,
  guestCount: 20,
  unitPriceMinor: 50000,
  totalMinor: 1_000_000,
  currency: "BDT",
  menu: [
    { name: "Kacchi biryani", foodCategory: "Main" },
    { name: "Cucumber salad", foodCategory: "Side" },
  ],
  preferenceMatchCount: 1,
  preferenceTermCount: 1,
};

const request = vi.fn<typeof fetch>();

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("fetch", request);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openAssistant() {
  fireEvent.click(screen.getByRole("button", { name: "Open FeastWeave catering assistant" }));
}

test("assistant captures event constraints and links only validated real package IDs", async () => {
  request.mockResolvedValue(
    Response.json({
      data: {
        type: "answer",
        message: "A current package fits your guest count and budget.",
        packages: [packageCard],
      },
    }),
  );
  render(<CateringAssistant />);
  openAssistant();

  fireEvent.change(screen.getByRole("textbox", { name: "Event type" }), {
    target: { value: "Wedding" },
  });
  fireEvent.change(screen.getByRole("spinbutton", { name: "Guest count" }), {
    target: { value: "20" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Total budget in BDT" }), {
    target: { value: "10000" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Food preferences" }), {
    target: { value: "vegetarian" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Message the catering assistant" }), {
    target: { value: "Find a suitable package." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));

  expect(
    await screen.findByText("A current package fits your guest count and budget."),
  ).toBeTruthy();
  const link = screen.getByRole("link", { name: /Wedding feast/ });
  expect(link.getAttribute("href")).toBe("/packages/" + packageId);
  expect(request).toHaveBeenCalledOnce();
  const body = JSON.parse(String(request.mock.calls[0]?.[1]?.body));
  expect(body).toMatchObject({
    message: "Find a suitable package.",
    eventType: "Wedding",
    guestCount: 20,
    budgetMinor: 1_000_000,
    preferences: "vegetarian",
  });
  expect(screen.getByText(/manager must confirm availability/i)).toBeTruthy();
});

test("assistant offers a keyboard-operable retry after an API failure", async () => {
  request.mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(
    Response.json({
      data: { type: "clarification", message: "Add an event type.", packages: [] },
    }),
  );
  render(<CateringAssistant />);
  openAssistant();
  fireEvent.change(screen.getByRole("textbox", { name: "Message the catering assistant" }), {
    target: { value: "I am planning an event." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));

  const retry = await screen.findByRole("button", { name: "Retry recommendation" });
  fireEvent.click(retry);
  expect(await screen.findByText("Add an event type.")).toBeTruthy();
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
});

test("Escape closes the assistant and returns focus to its launcher", async () => {
  render(<CateringAssistant />);
  openAssistant();
  fireEvent.keyDown(window, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Open FeastWeave catering assistant" }),
  );
});
