import { afterEach, expect, test, vi } from "vitest";

const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/dashboard-account", () => ({ dashboardRequest: request }));

import { CustomerDashboardError, submitCustomerReview } from "@/lib/customer-dashboard";

afterEach(() => request.mockReset());

test("eligible review input posts once to its booking-scoped endpoint", async () => {
  request.mockResolvedValue({
    status: "response",
    response: Response.json({ data: { id: "review-1" } }, { status: 201 }),
  });
  await expect(
    submitCustomerReview("booking-1", {
      rating: 5,
      feedback: "  Excellent service.  ",
      publicationConsent: true,
    }),
  ).resolves.toBeUndefined();
  expect(request).toHaveBeenCalledWith("/bookings/booking-1/reviews", {
    method: "POST",
    body: {
      rating: 5,
      feedback: "Excellent service.",
      publicationConsent: true,
    },
  });
});

test("invalid reviews are rejected before reaching the API", async () => {
  await expect(
    submitCustomerReview("booking-1", {
      rating: 6,
      feedback: "Review",
      publicationConsent: false,
    }),
  ).rejects.toBeInstanceOf(CustomerDashboardError);
  expect(request).not.toHaveBeenCalled();
});
