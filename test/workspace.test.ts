import { beforeEach, expect, test, vi } from "vitest";
import { dashboardRequest } from "@/lib/dashboard-account";
import { archiveManagedPackage, setManagedPackageAvailability } from "@/lib/manager-packages";
import { getSaved, setSaved, moderateReview } from "@/lib/workspace";
import { bookingSchema, estimateTotal, maxGuests } from "@/lib/booking";

vi.mock("@/lib/dashboard-account", () => ({ dashboardRequest: vi.fn() }));
const api = vi.mocked(dashboardRequest);
beforeEach(() => {
  api.mockReset();
});
test("a changed package cannot be archived or toggled by silently replacing the observed revision", async () => {
  const offer = { id: "revision-check", version: 3 };
  api.mockResolvedValue({ status: "response", response: new Response(null, { status: 412 }) });
  await expect(archiveManagedPackage(offer)).rejects.toMatchObject({ status: 412 });
  await expect(setManagedPackageAvailability(offer, true)).rejects.toMatchObject({ status: 412 });
  expect(api.mock.calls).toEqual([
    ["/management/packages/revision-check", { method: "DELETE", version: 3 }],
    [
      "/management/packages/revision-check",
      { method: "PATCH", body: { available: true }, version: 3 },
    ],
  ]);
});
test("saved packages remain removable if no longer public", async () => {
  const rows = [{ packageId: "pkg", offer: null }];
  api.mockResolvedValueOnce({
    status: "response",
    response: Response.json({ data: rows, meta: { page: 1, totalPages: 1, total: 1 } }),
  });
  expect((await getSaved(1, new AbortController().signal)).data).toEqual(rows);
  api.mockResolvedValueOnce({ status: "response", response: new Response(null, { status: 204 }) });
  await setSaved("pkg", false);
  expect(api).toHaveBeenLastCalledWith("/me/wishlist/pkg", { method: "DELETE", body: {} });
});
test("review publication includes the observed version and an audit reason", async () => {
  api.mockResolvedValue({ status: "response", response: new Response(null, { status: 412 }) });
  await expect(
    moderateReview(
      {
        id: "one",
        published: false,
        version: 7,
        createdAt: "2026-01-15",
        rating: 5,
        feedback: "All good",
        packageName: "Menu",
      },
      "  Checked content  ",
    ),
  ).rejects.toThrow(/changed/);
  expect(api).toHaveBeenCalledWith("/reviews/one", {
    method: "PATCH",
    version: 7,
    body: { published: true, reason: "Checked content" },
  });
});
test("checkout limits apply to both estimates and submissions", () => {
  const offer = { unitPriceMinor: 50000, minGuests: 10 };
  const form = {
    eventDate: "2099-01-01",
    eventType: "Wedding",
    venue: "Banquet Hall, Dhaka",
    specialRequirements: "",
    contact: "+8801700000000",
    guestCount: "1000",
  };
  expect(maxGuests(offer.unitPriceMinor)).toBe(1000);
  expect(estimateTotal(offer, "1000").valid).toBe(true);
  expect(estimateTotal(offer, "1001").valid).toBe(false);
  expect(bookingSchema(offer).safeParse(form).success).toBe(true);
  expect(bookingSchema(offer).safeParse({ ...form, guestCount: "1001" }).success).toBe(false);
  expect(bookingSchema(offer).safeParse({ ...form, contact: "--" }).success).toBe(false);
});
