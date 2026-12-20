import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

const api = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1").replace(/\/+$/, "");
const text = z.string().trim().min(1);
const id = z.string().regex(/^[\w-]+$/);
const photo = z.url({ protocol: /^https$/ }).nullable();
const category = z.object({ id, name: text });
export const categorySchema = category.extend({
  slug: text,
  description: text,
  icon: text.nullable(),
  image: photo,
});
// Earlier catalogue responses can still populate filters and link to packages by ID.
const publicCategory = categorySchema.partial({
  slug: true,
  description: true,
  icon: true,
  image: true,
});
export const packageCardSchema = z.object({
  id,
  name: text,
  category,
  cover: photo,
  summary: text,
  unitPriceMinor: z.int().positive(),
  currency: z.literal("BDT"),
  minGuests: z.int().positive(),
});
const details = packageCardSchema.extend({
  // The customer sends the observed revision back with a request so stale
  // terms are rejected before a booking is created.
  version: z.int().positive(),
  business: z.object({ name: text, description: text }),
  // Newer catalogue responses expose every package photo. Keep the field
  // permissive so one bad URL cannot hide an otherwise usable menu.
  images: z.array(z.string()).nullish(),
  menu: z
    .array(z.object({ id, name: text, description: text, foodCategory: text, image: photo }))
    .min(1),
  additionalInfo: z.string(),
});
const page = z.object({
  data: z.array(packageCardSchema),
  meta: z.object({
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
    totalPages: z.int().nonnegative(),
  }),
});
const testimonial = z.object({ id, feedback: text, rating: z.int().min(1).max(5) });
export type PackageSummary = z.infer<typeof packageCardSchema>;
export type PackagePage = z.infer<typeof page>;
export type PackageDetails = z.infer<typeof details>;
export type MenuItem = PackageDetails["menu"][number];
export type PublicCategory = z.infer<typeof publicCategory>;

// Booking and authentication links must use the same identifier shape the API accepts.
export function isValidPackageId(value: string) {
  return id.safeParse(value).success;
}
export type PackageFilter = {
  categoryId?: string;
  q?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  sort?: "priceAsc" | "priceDesc";
  page?: number;
  featured?: boolean;
  pageSize?: number;
};

export function formatPrice(minor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    currencyDisplay: "code",
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);
}

async function request(path: string, signal: AbortSignal) {
  const response = await fetch(api + path, {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  });
  if (response.status === 404 && path.startsWith("/packages/")) return null;
  if (!response.ok) throw new Error("Could not load the catalogue.");
  return response.json();
}

const defaults = { retry: false, staleTime: 30_000 } as const;

export function packageParams(filters: PackageFilter) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params;
}

export function packageQuery(filters: PackageFilter) {
  const params = packageParams(filters);
  return queryOptions({
    ...defaults,
    queryKey: ["packages", filters],
    queryFn: async ({ signal }) => page.parse(await request("/packages?" + params, signal)),
  });
}

export function detailQuery(packageId: string) {
  return queryOptions({
    ...defaults,
    queryKey: ["package", packageId],
    queryFn: async ({ signal }) => {
      if (!id.safeParse(packageId).success) return null;
      const result = await request("/packages/" + packageId, signal);
      return result === null ? null : z.object({ data: details }).parse(result).data;
    },
  });
}

export const categoryQuery = queryOptions({
  ...defaults,
  queryKey: ["categories"],
  queryFn: async ({ signal }) =>
    z.object({ data: z.array(publicCategory) }).parse(await request("/categories", signal)).data,
});

export const testimonialQuery = queryOptions({
  ...defaults,
  queryKey: ["testimonials"],
  queryFn: async ({ signal }) =>
    z.object({ data: z.array(testimonial) }).parse(await request("/testimonials", signal)).data,
});
