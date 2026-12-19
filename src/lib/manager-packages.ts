import { z } from "zod";
import { dashboardRequest } from "./dashboard-account";

const api = "/management/packages";
const mediaSchema = z.object({
  id: z.string().optional(),
  mediaId: z.string().optional(),
  url: z.url({ protocol: /^https$/ }),
});
const menuItemSchema = z.object({
  id: z.string().optional(),
  itemId: z.string().optional(),
  name: z.string(),
  description: z.string(),
  foodCategory: z.string(),
  imageId: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
});
const packageSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string().optional(),
  summary: z.string().optional(),
  categoryId: z.string().optional(),
  category: z.object({ id: z.string(), name: z.string() }).optional(),
  cover: z.string().nullable().optional(),
  imageIds: z.array(z.string()).optional(),
  images: z.array(z.union([z.string(), mediaSchema])).optional(),
  unitPriceMinor: z.int().positive(),
  minGuests: z.int().positive(),
  currency: z.string().optional(),
  menu: z.array(menuItemSchema).optional(),
  additionalInfo: z.string().optional(),
  available: z.boolean(),
  visibility: z.enum(["Public", "Hidden"]),
  archived: z.boolean().optional(),
  version: z.int().positive().optional(),
});
const packageDetailSchema = packageSchema.extend({ version: z.int().positive() });
const pageSchema = z.object({
  data: z.array(packageSchema),
  meta: z.object({
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
    totalPages: z.int().nonnegative(),
  }),
});
export type ManagedPackage = z.infer<typeof packageSchema>;
export type ManagedPackageDetail = z.infer<typeof packageDetailSchema>;
export type ManagedMenuItem = z.infer<typeof menuItemSchema>;
export type UploadedPackageImage = { id: string; url: string };
export type PackageInput = {
  name: string;
  description: string;
  categoryId: string;
  imageIds: string[];
  unitPriceMinor: number;
  minGuests: number;
  menu: {
    itemId?: string;
    name: string;
    description: string;
    foodCategory: string;
    imageId?: string;
  }[];
  additionalInfo: string;
  available: boolean;
  visibility: "Public" | "Hidden";
};

export class ManagerPackagesError extends Error {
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
    throw new ManagerPackagesError("Your session expired. Sign in and try again.", 401);
  }
  if (result.status === "disabled") {
    throw new ManagerPackagesError("This account is unavailable.", 403);
  }
  if (!result.response.ok) {
    if (result.response.status === 412) {
      throw new ManagerPackagesError(
        "This package changed elsewhere. Refresh the list and review the latest version.",
        412,
      );
    }
    if (result.response.status === 404) {
      throw new ManagerPackagesError(
        "This package is no longer available in your workspace. Refresh the list.",
        404,
      );
    }
    let message = "We couldn’t complete that package change. Please try again.";
    try {
      const body: unknown = await result.response.json();
      const parsed = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
      if (parsed.success && [400, 409, 413, 422].includes(result.response.status)) {
        message = parsed.data.error.message;
      }
    } catch {
      // Keep the safe, actionable message when the API does not return JSON.
    }
    throw new ManagerPackagesError(message, result.response.status);
  }
  return result.response;
}

function packagePath(id: string) {
  return api + "/" + encodeURIComponent(id);
}

export async function listManagerPackages(
  options: {
    q?: string;
    archived?: boolean;
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  } = {},
) {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    pageSize: String(options.pageSize ?? 12),
  });
  if (options.q?.trim()) params.set("q", options.q.trim());
  params.set("archived", String(options.archived ?? false));
  const response = await responseFor(api + "?" + params, { signal: options.signal });
  return pageSchema.parse(await response.json());
}

export async function getManagedPackage(id: string, signal?: AbortSignal) {
  const response = await responseFor(packagePath(id), { signal });
  return z.object({ data: packageDetailSchema }).parse(await response.json()).data;
}

export async function uploadPackageImage(file: File, purpose: "package" | "item") {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new ManagerPackagesError("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size === 0 || file.size > 10 * 1024 * 1024) {
    throw new ManagerPackagesError("Choose an image smaller than 10 MB.");
  }
  const form = new FormData();
  form.set("file", file);
  form.set("purpose", purpose);
  const response = await responseFor("/media", { method: "POST", body: form });
  const uploaded = z.object({ data: mediaSchema }).parse(await response.json()).data;
  const id = uploaded.id ?? uploaded.mediaId;
  if (!id) throw new ManagerPackagesError("The uploaded image response was incomplete.");
  return { id, url: uploaded.url };
}

export async function saveManagedPackage(
  id: string | undefined,
  version: number | undefined,
  input: PackageInput,
) {
  if (id && version === undefined) {
    throw new ManagerPackagesError("Refresh this package before saving changes.");
  }
  const response = await responseFor(id ? packagePath(id) : api, {
    method: id ? "PATCH" : "POST",
    version,
    body: input,
  });
  return z.object({ data: packageSchema }).parse(await response.json()).data;
}

export async function setManagedPackageAvailability(
  offer: Pick<ManagedPackage, "id">,
  available: boolean,
) {
  const current = await getManagedPackage(offer.id);
  const response = await responseFor(packagePath(current.id), {
    method: "PATCH",
    version: current.version,
    body: { available },
  });
  return z.object({ data: packageSchema }).parse(await response.json()).data;
}

export async function archiveManagedPackage(offer: Pick<ManagedPackage, "id">) {
  const current = await getManagedPackage(offer.id);
  await responseFor(packagePath(current.id), {
    method: "DELETE",
    version: current.version,
  });
}
