import { z } from "zod";
import { packageParams, type PackageFilter } from "./catalogue";

const integer = z
  .string()
  .regex(/^\d{1,16}$/)
  .transform(Number)
  .pipe(z.int().nonnegative());
const criteria = z.object({
  q: z
    .string()
    .max(160)
    .trim()
    .refine((text) => !text.includes("\0"))
    .optional(),
  categoryId: z
    .string()
    .regex(/^[a-f\d]{24}$/i)
    .toLowerCase()
    .optional(),
  minPriceMinor: integer.optional(),
  maxPriceMinor: integer.optional(),
  sort: z.enum(["priceAsc", "priceDesc"]).optional(),
  page: integer.pipe(z.number().min(1).max(1_000_000)).default(1),
  pageSize: integer.pipe(z.number().min(1).max(50)).default(12),
});

export type MarketplaceFilters = z.infer<typeof criteria>;

export function readPackageFilters(params: Pick<URLSearchParams, "getAll">) {
  const values: Record<string, string> = {};
  for (const key of Object.keys(criteria.shape)) {
    const entries = params.getAll(key);
    if (entries.length > 1) return null;
    if (entries[0]) values[key] = entries[0];
  }
  const parsed = criteria.safeParse(values);
  if (!parsed.success) return null;
  const { minPriceMinor, maxPriceMinor } = parsed.data;
  if ((minPriceMinor ?? 0) > (maxPriceMinor ?? Infinity)) return null;
  return parsed.data;
}

export function packagesHref(filters: PackageFilter, basePath = "/packages") {
  const params = packageParams(filters);
  if (filters.page === 1) params.delete("page");
  if (filters.pageSize === 12) params.delete("pageSize");
  return params.size ? basePath + "?" + params : basePath;
}

// Parse the decimal digits directly so a price like 19.99 never rounds down a poisha.
export function priceMinor(input: string) {
  const text = input.trim();
  if (!text) return undefined;
  if (!/^(?:\d{1,14}(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const minor = Number(whole + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(minor) ? minor : null;
}

export function priceInput(minor?: number) {
  if (minor === undefined) return "";
  const digits = String(minor).padStart(3, "0");
  return digits.slice(0, -2) + (minor % 100 ? "." + digits.slice(-2) : "");
}
