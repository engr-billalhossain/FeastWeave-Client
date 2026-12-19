import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ContactForm } from "@/components/public/contact-form";
import { contactMailto, contactSchema } from "@/lib/contact";

afterEach(cleanup);

test("missing and malformed details are reported beside their fields", async () => {
  render(<ContactForm />);
  fireEvent.click(screen.getByRole("button", { name: /Prepare email/ }));

  await waitFor(() => expect(screen.getAllByRole("alert")).toHaveLength(4));
  expect(screen.getByLabelText(/Your name/).getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByText("Enter a valid email address.")).toBeTruthy();
  expect(screen.getByText("Choose a topic for your message.")).toBeTruthy();
  expect(screen.queryByRole("status")).toBeNull();
});

test("a valid message produces a reviewable email draft and no delivery claim", async () => {
  render(<ContactForm />);
  fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: "Rahim Ahmed" } });
  fireEvent.change(screen.getByLabelText(/Email address/), {
    target: { value: "rahim@example.test" },
  });
  fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: "event" } });
  fireEvent.change(screen.getByLabelText(/Message/), {
    target: { value: "We are planning a family lunch for about 60 guests next April." },
  });
  fireEvent.click(screen.getByRole("button", { name: /Prepare email/ }));

  const status = await screen.findByRole("status");
  expect(status.textContent).toContain("Nothing has been delivered yet");
  const draft = within(status).getByRole("link", { name: /Open prepared email/ });
  const href = draft.getAttribute("href")!;
  expect(href.startsWith("mailto:")).toBe(true);
  const url = new URL(href);
  expect(url.searchParams.get("subject")).toContain("Event enquiry");
  expect(url.searchParams.get("body")).toContain("60 guests");
  expect(screen.queryByText(/message sent|successfully sent|we have received/i)).toBeNull();
});

test("the shared schema and mail draft agree on validated values", () => {
  const values = {
    name: "Rahim Ahmed",
    email: "rahim@example.test",
    topic: "partner" as const,
    message: "We cater garden dinners for up to 120 guests in Dhaka.",
  };
  expect(contactSchema.safeParse(values).success).toBe(true);
  expect(contactMailto(values).split("?")[0]).toBe("mailto:info.billalhossain001@gmail.com");
});
