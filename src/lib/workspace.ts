import { z } from "zod";
import { packageCardSchema } from "./catalogue";
import { dashboardRequest, type DashboardRequest } from "./dashboard-account";

const meta = z.object({
  page: z.int().positive(),
  totalPages: z.int().nonnegative(),
  total: z.int().nonnegative(),
});
const review = z.object({
  id: z.string(),
  packageName: z.string(),
  rating: z.int().min(1).max(5),
  feedback: z.string(),
  createdAt: z.string(),
  version: z.int().positive(),
  published: z.boolean(),
});
export type Review = z.infer<typeof review>;
const saved = z.object({ packageId: z.string(), offer: packageCardSchema.nullable() });
const savedPath = "/me/wishlist";

async function request(path: string, options: DashboardRequest) {
  const result = await dashboardRequest(path, options);
  if (result.status !== "response") throw new Error("Sign in again to access your workspace.");
  if (!result.response.ok) {
    if (result.response.status === 404) throw new Error("This item is no longer available.");
    if (result.response.status === 412)
      throw new Error("This item changed. Refresh and try again.");
    throw new Error("Couldn’t complete this request. Try again.");
  }
  return result.response;
}
export async function getSaved(page: number, signal: AbortSignal) {
  return z
    .object({ data: z.array(saved), meta })
    .parse(await (await request(savedPath + "?page=" + page, { signal })).json());
}
export async function isSaved(id: string, signal: AbortSignal) {
  return z
    .object({ data: z.object({ saved: z.boolean() }) })
    .parse(await (await request(savedPath + "/" + encodeURIComponent(id), { signal })).json()).data
    .saved;
}
export async function setSaved(id: string, value: boolean) {
  await request(savedPath + "/" + encodeURIComponent(id), {
    method: value ? "PUT" : "DELETE",
    body: {},
  });
}
export async function getReviews(page: number, signal: AbortSignal) {
  return z
    .object({ data: z.array(review), meta })
    .parse(await (await request("/reviews?page=" + page, { signal })).json());
}
export async function moderateReview(item: Review, reason: string) {
  await request("/reviews/" + encodeURIComponent(item.id), {
    method: "PATCH",
    version: item.version,
    body: { published: !item.published, reason: reason.trim() },
  });
}
