import { afterEach, expect, test, vi } from "vitest";

const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/dashboard-account", () => ({ dashboardRequest: request }));

import {
  getManagerProfile,
  updateManagerBusiness,
  updateManagerPersonalProfile,
} from "@/lib/manager-profile";

afterEach(() => request.mockReset());

const manager = {
  user: {
    id: "manager-1",
    name: "Sam Manager",
    email: "sam@example.test",
    image: null,
  },
  role: "Manager",
  active: true,
  version: 4,
  phone: "01700000000",
  address: "Dhaka",
  business: {
    version: 2,
    name: "Garden Table",
    description: "Seasonal catering",
    phone: "01800000000",
    address: "Dhaka",
    image: null,
  },
};

test("manager profile reads include their business information", async () => {
  request.mockResolvedValue({
    status: "response",
    response: Response.json({ data: manager }),
  });
  await expect(getManagerProfile()).resolves.toMatchObject({
    role: "Manager",
    business: { name: "Garden Table" },
  });
  expect(request).toHaveBeenCalledWith("/me", { signal: undefined });
});

test("profile and business updates use the current versions and owned media IDs", async () => {
  request.mockResolvedValue({
    status: "response",
    response: Response.json({ data: manager }),
  });
  await updateManagerPersonalProfile(4, {
    name: " Sam Manager ",
    phone: " 01700000000 ",
    address: " Dhaka ",
    imageId: "owned-avatar",
  });
  expect(request).toHaveBeenLastCalledWith("/me", {
    method: "PATCH",
    version: 4,
    body: {
      name: "Sam Manager",
      phone: "01700000000",
      address: "Dhaka",
      imageId: "owned-avatar",
    },
  });

  request.mockResolvedValue({
    status: "response",
    response: Response.json({ data: manager.business }),
  });
  await updateManagerBusiness(2, {
    name: " Garden Table ",
    description: " Seasonal catering ",
    phone: " 01800000000 ",
    address: " Dhaka ",
    imageId: "owned-business-image",
  });
  expect(request).toHaveBeenLastCalledWith("/me/business", {
    method: "PATCH",
    version: 2,
    body: {
      name: "Garden Table",
      description: "Seasonal catering",
      phone: "01800000000",
      address: "Dhaka",
      imageId: "owned-business-image",
    },
  });
});
