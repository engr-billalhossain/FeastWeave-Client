import { z } from "zod";
import { categorySchema } from "./catalogue";
import { dashboardRequest, type DashboardRequest } from "./dashboard-account";
import { uploadImage } from "./media";

const adminCategory = categorySchema.extend({
  active: z.boolean(),
  imageId: z.string().nullable(),
  packageCount: z.int().nonnegative(),
  version: z.int().positive(),
});
export type AdminCategory = z.infer<typeof adminCategory>;
export type CategoryAction =
  { mode: "create"; category?: undefined } | { mode: "edit" | "delete"; category: AdminCategory };

const path = "/admin/categories";
const apiError = z.object({ error: z.object({ message: z.string() }) });
export class CategoryError extends Error {}

async function categoryRequest(id: string | undefined, options: DashboardRequest) {
  const result = await dashboardRequest(id ? path + "/" + id : path, options);
  if (result.status !== "response")
    throw new CategoryError("Sign in with an active admin account.");
  const response = result.response;
  if (!response.ok) {
    if (response.status === 412 || response.status === 404) {
      throw new CategoryError(
        "This category changed. Close this window and check the latest list.",
      );
    }
    const error = apiError.safeParse(await response.json().catch(() => null));
    if (error.success && [409, 422].includes(response.status))
      throw new CategoryError(error.data.error.message);
    throw new CategoryError("Couldn’t access the categories. Please try again.");
  }
  return response;
}

export async function listCategories(signal: AbortSignal) {
  const response = await categoryRequest(undefined, { signal });
  return z.object({ data: z.array(adminCategory) }).parse(await response.json()).data;
}

export async function saveCategory(action: CategoryAction, fields: FormData, photo?: File | null) {
  const { category, mode } = action;
  if (mode === "delete") {
    await categoryRequest(category.id, { method: "DELETE", version: category.version });
    return;
  }
  const text = (key: string) => String(fields.get(key) ?? "").trim();
  const icon = text("icon") || null;
  const imageId =
    photo === undefined
      ? (category?.imageId ?? null)
      : photo
        ? (await uploadImage(photo, "category")).id
        : null;
  if (!icon && !imageId) throw new CategoryError("Choose an icon or upload a category photo.");
  const response = await categoryRequest(category?.id, {
    method: mode === "edit" ? "PATCH" : "POST",
    version: category?.version,
    body: {
      name: text("name"),
      slug: text("slug") || undefined,
      description: text("description"),
      active: fields.has("active"),
      icon,
      imageId,
    },
  });
  z.object({ data: adminCategory }).parse(await response.json());
}
