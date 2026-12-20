import { z } from "zod";
import { dashboardRequest } from "./dashboard-account";

const businessSchema = z
  .object({
    version: z.int().positive().optional(),
    authorized: z.boolean().optional(),
    name: z.string().optional(),
    description: z.string().optional(),
    phone: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    image: z.string().nullable().optional(),
  })
  .nullable();

const managerProfileSchema = z.object({
  user: z.object({
    id: z.string().min(1),
    name: z.string(),
    email: z.string(),
    image: z.string().nullish(),
  }),
  role: z.literal("Manager"),
  active: z.literal(true),
  version: z.int().positive(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  business: businessSchema.optional(),
});

export type ManagerProfile = z.infer<typeof managerProfileSchema>;

export class ManagerProfileError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

async function responseFor(path: string, options: Parameters<typeof dashboardRequest>[1] = {}) {
  const result = await dashboardRequest(path, options);
  if (result.status === "guest") {
    throw new ManagerProfileError("Your session expired. Sign in and try again.", 401);
  }
  if (result.status === "disabled") {
    throw new ManagerProfileError("This account is unavailable.", 403);
  }
  if (!result.response.ok) {
    let message = "We couldn’t save your profile. Try again.";
    try {
      const body: unknown = await result.response.json();
      const parsed = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
      if (parsed.success) message = parsed.data.error.message;
    } catch {
      // Keep the actionable fallback when the API does not return JSON.
    }
    throw new ManagerProfileError(message, result.response.status);
  }
  return result.response;
}

export async function getManagerProfile(signal?: AbortSignal) {
  const response = await responseFor("/me", { signal });
  return z.object({ data: managerProfileSchema }).parse(await response.json()).data;
}

export async function updateManagerPersonalProfile(
  version: number,
  fields: { name: string; phone: string; address: string; imageId?: string | null },
) {
  const response = await responseFor("/me", {
    method: "PATCH",
    version,
    body: {
      name: fields.name.trim(),
      phone: fields.phone.trim(),
      address: fields.address.trim(),
      ...(fields.imageId !== undefined && { imageId: fields.imageId }),
    },
  });
  return z.object({ data: managerProfileSchema }).parse(await response.json()).data;
}

export async function updateManagerBusiness(
  version: number,
  fields: {
    name: string;
    description: string;
    phone: string;
    address: string;
    imageId?: string | null;
  },
) {
  const response = await responseFor("/me/business", {
    method: "PATCH",
    version,
    body: {
      name: fields.name.trim(),
      description: fields.description.trim(),
      phone: fields.phone.trim(),
      address: fields.address.trim(),
      ...(fields.imageId !== undefined && { imageId: fields.imageId }),
    },
  });
  return z
    .object({ data: managerProfileSchema.shape.business.unwrap() })
    .parse(await response.json()).data;
}
