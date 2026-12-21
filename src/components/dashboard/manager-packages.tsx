"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { z } from "zod";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Eye,
  ImagePlus,
  PackageOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { categoryQuery, formatPrice } from "@/lib/catalogue";
import {
  archiveManagedPackage,
  getManagedPackage,
  listManagerPackages,
  ManagerPackagesError,
  saveManagedPackage,
  setManagedPackageAvailability,
  type ManagedPackage,
  type ManagedPackageDetail,
  type PackageInput,
} from "@/lib/manager-packages";
import { imageAccept, ImageUploadError, uploadImage } from "@/lib/media";

const pageSize = 12;
const packageFormSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(160),
  description: z.string().trim().min(10, "Add a little more detail.").max(2000),
  categoryId: z.string().min(1, "Choose a catering category."),
  price: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a price with up to two decimal places.")
    .refine((value) => Number(value) > 0, "Enter a price greater than zero."),
  minGuests: z
    .string()
    .regex(/^[1-9]\d*$/, "Enter a whole number greater than zero.")
    .refine((value) => Number(value) <= 100000, "Enter a lower guest minimum."),
  images: z
    .array(z.object({ id: z.string().min(1), url: z.string() }))
    .min(1, "Upload at least one package photo.")
    .max(12, "Add no more than 12 package photos."),
  available: z.boolean(),
  visibility: z.enum(["Public", "Hidden"]),
  additionalInfo: z.string().max(2000),
  menu: z
    .array(
      z.object({
        itemId: z.string().optional(),
        name: z.string().trim().min(1, "Name this menu item.").max(120),
        description: z.string().trim().min(1, "Describe this menu item.").max(500),
        foodCategory: z.string().trim().min(1, "Add a food category.").max(80),
        image: z.object({ id: z.string(), url: z.string() }).nullable(),
      }),
    )
    .min(1, "Add at least one menu item.")
    .max(100),
});

type PackageFormValues = z.infer<typeof packageFormSchema>;
type EditorState = { id?: string } | null;
type ImagePreview = { src: string; alt: string };

function isImageUrl(value: string | null | undefined): value is string {
  return !!value && /^https:\/\//i.test(value);
}

function PackageImage({ src, alt, className }: ImagePreview & { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#edf1eb] ${className ?? ""}`}>
      {isImageUrl(src) ? (
        <Image src={src} alt={alt} fill unoptimized className="object-cover" />
      ) : (
        <div className="grid h-full place-items-center text-[#8b9b8e]">
          <Utensils aria-hidden="true" className="size-7" strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}

function managedOfferImages(offer: ManagedPackage) {
  const ids = offer.imageIds ?? [];
  const photos = offer.images ?? [];
  return ids.map((id, index) => {
    const source = photos[index];
    const url = typeof source === "string" ? source : source?.url;
    return { id, url: url ?? (index === 0 && isImageUrl(offer.cover) ? offer.cover : "") };
  });
}

function formDefaults(offer?: ManagedPackage): PackageFormValues {
  return {
    name: offer?.name ?? "",
    description: offer?.description ?? offer?.summary ?? "",
    categoryId: offer?.categoryId ?? offer?.category?.id ?? "",
    price: offer ? (offer.unitPriceMinor / 100).toFixed(2) : "",
    minGuests: offer ? String(offer.minGuests) : "",
    images: offer ? managedOfferImages(offer) : [],
    available: offer?.available ?? true,
    visibility: offer?.visibility ?? "Hidden",
    additionalInfo: offer?.additionalInfo ?? "",
    menu: offer?.menu?.map((item) => ({
      itemId: item.itemId ?? item.id,
      name: item.name,
      description: item.description,
      foodCategory: item.foodCategory,
      image: item.imageId || item.image ? { id: item.imageId ?? "", url: item.image ?? "" } : null,
    })) ?? [{ name: "", description: "", foodCategory: "", image: null }],
  };
}

function PreviewDialog({ values }: { values: PackageFormValues }) {
  const [open, setOpen] = useState(false);
  const cover = values.images[0]?.url ?? "";
  const categoryName = useQuery(categoryQuery).data?.find(
    (category) => category.id === values.categoryId,
  )?.name;
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Eye aria-hidden="true" /> Preview
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[min(48rem,calc(100%-2rem))]">
          <DialogHeader>
            <DialogTitle>Guest preview</DialogTitle>
            <DialogDescription>
              See how your package details and included menu read.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 sm:grid-cols-[1fr_1fr]">
            <div className="space-y-4">
              <PackageImage
                src={cover}
                alt={values.name || "Package cover"}
                className="aspect-[4/3] rounded-xl"
              />
              <div>
                <p className="text-xs font-semibold tracking-[0.12em] text-[#75867a] uppercase">
                  {categoryName || "Catering package"}
                </p>
                <h3 className="mt-2 font-heading text-2xl font-semibold text-[#23372f]">
                  {values.name || "Your package name"}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#69776e]">
                  {values.description || "A description of your package will appear here."}
                </p>
                <p className="mt-4 font-semibold text-[#214d3d]">
                  {Number(values.price) > 0
                    ? `${formatPrice(Math.round(Number(values.price) * 100))} / guest`
                    : "Price per guest"}
                </p>
                <p className="mt-1 text-xs text-[#78867d]">
                  Minimum {values.minGuests || "—"} guests
                </p>
              </div>
            </div>
            <div>
              <h3 className="font-heading text-lg font-semibold text-[#23372f]">Included menu</h3>
              <ul className="mt-3 divide-y divide-[#edf0eb]">
                {values.menu.map((item, index) => (
                  <li key={`${item.itemId ?? "new"}-${index}`} className="flex gap-3 py-3">
                    {item.image?.url ? (
                      <PackageImage
                        src={item.image.url}
                        alt=""
                        className="size-14 shrink-0 rounded-lg"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="font-medium text-[#34473c]">
                        {item.name || `Menu item ${index + 1}`}
                      </p>
                      <p className="mt-0.5 text-xs text-[#738078]">
                        {item.foodCategory || "Food category"}
                      </p>
                      <p className="mt-1 text-sm text-[#69776e]">
                        {item.description || "Item description"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              {values.additionalInfo && (
                <p className="mt-4 rounded-xl bg-[#f7f8f6] p-4 text-sm leading-relaxed text-[#69776e]">
                  {values.additionalInfo}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              Back to editing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PackageEditor({
  offer,
  saving,
  onCancel,
  onSave,
}: {
  offer?: ManagedPackageDetail;
  saving: boolean;
  onCancel: () => void;
  onSave: (version: number | undefined, input: PackageInput) => void;
}) {
  const categories = useQuery(categoryQuery);
  const [uploading, setUploading] = useState("");
  const activeUpload = useRef<AbortController | null>(null);
  useEffect(() => () => activeUpload.current?.abort(), []);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Keep If-Match tied to the values the manager started editing across background refetches.
  const [draft] = useState(() => ({ version: offer?.version, values: formDefaults(offer) }));
  const form = useForm<PackageFormValues>({
    resolver: zodResolver(packageFormSchema),
    defaultValues: draft.values,
  });
  const photos = useFieldArray({ control: form.control, name: "images" });
  const menu = useFieldArray({ control: form.control, name: "menu" });
  useWatch({ control: form.control });
  const values = form.getValues();

  async function addImages(files: File[], menuIndex?: number) {
    if (!files.length || activeUpload.current || saving) return;
    if (menuIndex === undefined && photos.fields.length + files.length > 12) {
      setUploadError("Add no more than 12 package photos.");
      return;
    }
    const controller = new AbortController();
    activeUpload.current = controller;
    setUploadError(null);
    try {
      for (const [index, file] of files.entries()) {
        setUploading(
          files.length > 1
            ? `Uploading photo ${index + 1} of ${files.length}…`
            : "Uploading photo…",
        );
        const uploaded = await uploadImage(
          file,
          menuIndex === undefined ? "package" : "item",
          controller.signal,
        );
        if (controller.signal.aborted) return;
        if (menuIndex === undefined) {
          if (form.getValues("images").some(({ id }) => id === uploaded.id)) {
            throw new ImageUploadError("This photo is already in the package.");
          }
          photos.append(uploaded);
        } else {
          form.setValue(`menu.${menuIndex}.image`, uploaded, { shouldDirty: true });
        }
      }
      toast.success(files.length === 1 ? "Photo uploaded." : "Photos uploaded.");
    } catch (error) {
      if (controller.signal.aborted) return;
      const message =
        error instanceof ImageUploadError
          ? error.message
          : "Couldn’t upload that image. Please try again.";
      setUploadError(message);
      toast.error(message);
    } finally {
      activeUpload.current = null;
      setUploading("");
    }
  }

  function submit(fields: PackageFormValues) {
    if (saving || uploading) return;
    const price = Math.round(Number(fields.price) * 100);
    const minimumGuests = Number(fields.minGuests);
    if (!Number.isSafeInteger(price) || !Number.isSafeInteger(price * minimumGuests)) {
      form.setError("price", { message: "That price and guest minimum are too large." });
      return;
    }
    if (price * minimumGuests < 1000 || price * minimumGuests > 50_000_000) {
      form.setError("price", {
        message: "The minimum booking total must be between BDT 10 and BDT 500,000.",
      });
      return;
    }
    onSave(draft.version, {
      name: fields.name.trim(),
      description: fields.description.trim(),
      categoryId: fields.categoryId,
      imageIds: fields.images.map((image) => image.id),
      unitPriceMinor: price,
      minGuests: minimumGuests,
      menu: fields.menu.map((item) => ({
        ...(item.itemId && { itemId: item.itemId }),
        name: item.name.trim(),
        description: item.description.trim(),
        foodCategory: item.foodCategory.trim(),
        ...(item.image?.id && { imageId: item.image.id }),
      })),
      additionalInfo: fields.additionalInfo.trim(),
      available: fields.available,
      visibility: fields.visibility,
    });
  }

  if (categories.isPending) return <p role="status">Loading package form…</p>;
  if (categories.isError) {
    return (
      <section role="alert" className="rounded-2xl border border-[#e7e9e4] bg-white p-6">
        <p className="text-sm text-[#53645a]">Couldn’t load catering categories.</p>
        <Button className="mt-4" variant="outline" onClick={() => void categories.refetch()}>
          Try again
        </Button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl">
      <Button type="button" variant="ghost" onClick={onCancel} className="mb-4 -ml-3">
        <ArrowLeft aria-hidden="true" /> Back to packages
      </Button>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
            {offer ? "Update your offer" : "Build a new offer"}
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-4xl">
            {offer ? "Edit package" : "Create a package"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Keep pricing, guest requirements, photos and the full menu together.
          </p>
        </div>
        <PreviewDialog values={values} />
      </div>

      <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
        <section className="rounded-2xl border border-[#e7e9e4] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:p-7">
          <div className="mb-6">
            <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              01 · Package basics
            </p>
            <h2 className="mt-1 font-heading text-xl font-semibold text-[#283c32]">
              Give your offer a clear introduction
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Package name" className="sm:col-span-2">
              <Input
                {...form.register("name")}
                required
                maxLength={160}
                placeholder="e.g. Garden celebration buffet"
              />
            </Field>
            <Field
              label="Description"
              className="sm:col-span-2"
              error={form.formState.errors.description?.message}
            >
              <Textarea
                {...form.register("description")}
                required
                maxLength={2000}
                placeholder="Describe the experience and what guests can expect."
                className="min-h-28"
              />
            </Field>
            <Field label="Catering category" error={form.formState.errors.categoryId?.message}>
              <select
                {...form.register("categoryId")}
                className="min-h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground"
                required
              >
                <option value="">Choose a category</option>
                {categories.data.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Minimum guests" error={form.formState.errors.minGuests?.message}>
              <Input
                {...form.register("minGuests")}
                type="number"
                min={1}
                max={100000}
                step={1}
                required
                placeholder="20"
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e7e9e4] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:p-7">
          <div className="mb-6">
            <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              02 · Pricing & availability
            </p>
            <h2 className="mt-1 font-heading text-xl font-semibold text-[#283c32]">
              Set the terms for future bookings
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Price per guest (BDT)"
              description="Use up to two decimal places. Existing bookings keep their original price."
              error={form.formState.errors.price?.message}
            >
              <Input
                {...form.register("price")}
                inputMode="decimal"
                placeholder="850.00"
                required
              />
            </Field>
            <Field label="Visibility">
              <select
                {...form.register("visibility")}
                className="min-h-11 w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground"
              >
                <option value="Hidden">Hidden from guests</option>
                <option value="Public">Visible in the catalogue</option>
              </select>
            </Field>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-[#e7e9e4] px-4 py-3 text-sm font-medium text-[#46584c]">
              <input
                {...form.register("available")}
                type="checkbox"
                className="size-4 accent-[#387457]"
              />
              Accept new booking requests
            </label>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#78867d]">
            Availability and visibility are independent. Pausing an offer does not change its
            listing visibility or any existing booking.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e7e9e4] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                03 · Package photos
              </p>
              <h2 className="mt-1 font-heading text-xl font-semibold text-[#283c32]">
                Add your own food photography
              </h2>
            </div>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#dce4dc] px-3.5 text-sm font-semibold text-[#365b45] transition-colors hover:bg-[#f4f7f3] has-focus-visible:ring-2 has-disabled:opacity-50">
              <ImagePlus aria-hidden="true" className="size-4" />
              Add photo
              <input
                type="file"
                accept={imageAccept}
                multiple
                className="sr-only"
                disabled={saving || !!uploading || photos.fields.length >= 12}
                onChange={(event) => {
                  const input = event.currentTarget;
                  void addImages(Array.from(input.files ?? []));
                  input.value = "";
                }}
              />
            </label>
          </div>
          <p className="mb-4 text-sm text-[#78867d]">
            Choose up to 12 photos. The first is your cover. JPEG, PNG or WebP, up to 10 MB each.
            Photos upload to ImgBB when selected. Anyone with the image link can view them.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence initial={false}>
              {photos.fields.map((photo, index) => (
                <motion.div
                  layout
                  key={photo.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="group relative"
                >
                  <PackageImage
                    src={values.images[index]?.url ?? ""}
                    alt={`${values.name || "Package"} photo ${index + 1}`}
                    className="aspect-[4/3] rounded-xl"
                  />
                  <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
                    {index === 0 ? (
                      <Badge variant="success">Cover photo</Badge>
                    ) : (
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-[#53645a]">
                        Photo {index + 1}
                      </span>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      aria-label={`Remove photo ${index + 1}`}
                      disabled={saving || !!uploading}
                      className="size-9 rounded-full"
                      onClick={() => photos.remove(index)}
                    >
                      <X aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {form.formState.errors.images?.message && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {form.formState.errors.images.message}
            </p>
          )}
          {uploadError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {uploadError}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[#e7e9e4] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:p-7">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                04 · Included menu
              </p>
              <h2 className="mt-1 font-heading text-xl font-semibold text-[#283c32]">
                Build the menu inside this package
              </h2>
              <p className="mt-1 text-sm text-[#78867d]">
                Menu items are saved with the package; no separate menu page is needed.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={menu.fields.length >= 100}
              onClick={() =>
                menu.append({ name: "", description: "", foodCategory: "", image: null })
              }
            >
              <Plus aria-hidden="true" /> Add menu item
            </Button>
          </div>
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {menu.fields.map((field, index) => (
                <motion.li
                  layout
                  key={field.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-xl border border-[#e7e9e4] bg-[#fbfcfa] p-4 sm:p-5"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="grid size-8 place-items-center rounded-lg bg-[#edf3ed] text-[#41684f]">
                        <Utensils aria-hidden="true" className="size-4" />
                      </span>
                      <h3 className="text-sm font-semibold text-[#3d5144]">
                        Menu item {index + 1}
                      </h3>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={saving || !!uploading || menu.fields.length === 1}
                      aria-label={`Remove menu item ${index + 1}`}
                      onClick={() => menu.remove(index)}
                      className="text-[#8b5a53] hover:text-destructive"
                    >
                      <Trash2 aria-hidden="true" className="size-4" /> Remove
                    </Button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Item name"
                      error={form.formState.errors.menu?.[index]?.name?.message}
                    >
                      <Input
                        {...form.register(`menu.${index}.name`)}
                        required
                        maxLength={120}
                        placeholder="e.g. Saffron vegetable pulao"
                      />
                    </Field>
                    <Field
                      label="Food category"
                      error={form.formState.errors.menu?.[index]?.foodCategory?.message}
                    >
                      <Input
                        {...form.register(`menu.${index}.foodCategory`)}
                        required
                        maxLength={80}
                        placeholder="Main course"
                      />
                    </Field>
                    <Field
                      label="Short description"
                      className="sm:col-span-2"
                      error={form.formState.errors.menu?.[index]?.description?.message}
                    >
                      <Textarea
                        {...form.register(`menu.${index}.description`)}
                        required
                        maxLength={500}
                        placeholder="Describe the ingredients or preparation."
                        className="min-h-20"
                      />
                    </Field>
                    <div className="flex items-center gap-3 sm:col-span-2">
                      {values.menu[index]?.image?.url ? (
                        <PackageImage
                          src={values.menu[index]?.image?.url ?? ""}
                          alt=""
                          className="size-16 shrink-0 rounded-lg"
                        />
                      ) : null}
                      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#dce4dc] px-3.5 text-sm font-medium text-[#365b45] hover:bg-[#f4f7f3] has-focus-visible:ring-2 has-disabled:opacity-50">
                        <ImagePlus aria-hidden="true" className="size-4" />
                        {values.menu[index]?.image ? "Replace item photo" : "Add item photo"}
                        <input
                          type="file"
                          accept={imageAccept}
                          className="sr-only"
                          disabled={saving || !!uploading}
                          onChange={(event) => {
                            const input = event.currentTarget;
                            void addImages(Array.from(input.files ?? []), index);
                            input.value = "";
                          }}
                        />
                      </label>
                      {values.menu[index]?.image && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => form.setValue(`menu.${index}.image`, null)}
                          disabled={saving || !!uploading}
                        >
                          Remove photo
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {form.formState.errors.menu?.message && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {form.formState.errors.menu.message}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[#e7e9e4] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:p-7">
          <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            05 · Additional details
          </p>
          <h2 className="mt-1 mb-4 font-heading text-xl font-semibold text-[#283c32]">
            Add useful finishing touches
          </h2>
          <Field
            label="Additional information"
            description="Mention service inclusions, dietary notes, setup or anything else guests should know."
          >
            <Textarea
              {...form.register("additionalInfo")}
              maxLength={2000}
              placeholder="Serving equipment, setup details, dietary accommodations…"
            />
          </Field>
        </section>

        <div className="sticky bottom-3 z-10 flex flex-wrap justify-end gap-3 rounded-2xl border border-[#e7e9e4] bg-white/95 p-3 shadow-lg backdrop-blur">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={saving || !!uploading}>
            <span aria-live="polite">
              {uploading || (offer ? "Save package" : "Create package")}
            </span>
          </Button>
        </div>
      </form>
    </section>
  );
}

function PackageCard({
  offer,
  archived,
  busy,
  onEdit,
  onPreview,
  onAvailability,
  onArchive,
}: {
  offer: ManagedPackage;
  archived: boolean;
  busy: boolean;
  onEdit: () => void;
  onPreview: () => void;
  onAvailability: () => void;
  onArchive: () => void;
}) {
  const categoryName = offer.category?.name ?? "Catering package";
  return (
    <motion.article
      layout
      className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]"
    >
      <div className="relative">
        <PackageImage src={offer.cover ?? ""} alt={offer.name} className="aspect-[16/9]" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <Badge variant={offer.available ? "success" : "neutral"}>
            {offer.available ? "Available" : "Paused"}
          </Badge>
          <Badge variant={offer.visibility === "Public" ? "default" : "neutral"}>
            {offer.visibility === "Public" ? "Visible" : "Hidden"}
          </Badge>
          {archived && <Badge variant="neutral">Archived</Badge>}
        </div>
      </div>
      <div className="p-5">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {categoryName}
        </p>
        <h2 className="mt-1 font-heading text-xl font-semibold text-[#283c32]">{offer.name}</h2>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-muted-foreground">
          {offer.description ?? offer.summary ?? "A package prepared for your next gathering."}
        </p>
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#edf0eb] pt-4">
          <div>
            <p className="font-heading text-lg font-semibold text-[#214d3d]">
              {formatPrice(offer.unitPriceMinor)}
              <span className="ml-1 text-xs font-normal text-[#78867d]">/ guest</span>
            </p>
            <p className="mt-0.5 text-xs text-[#78867d]">Minimum {offer.minGuests} guests</p>
          </div>
          <span className="text-xs text-[#78867d]">
            {offer.menu?.length ?? 0} menu {offer.menu?.length === 1 ? "item" : "items"}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onPreview}>
            <Eye aria-hidden="true" /> Preview
          </Button>
          {!archived && (
            <>
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Pencil aria-hidden="true" /> Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={onAvailability}
                aria-label={`${offer.available ? "Pause" : "Make available"} ${offer.name}`}
              >
                {offer.available ? "Pause" : "Make available"}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto text-[#8b5a53] hover:text-destructive"
                aria-label={`Archive ${offer.name}`}
                onClick={onArchive}
              >
                <Archive aria-hidden="true" className="size-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function PackagePreview({ offer, onClose }: { offer: ManagedPackage; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[min(48rem,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>{offer.name}</DialogTitle>
          <DialogDescription>
            {offer.category?.name ?? "Catering package"} · {formatPrice(offer.unitPriceMinor)} per
            guest · Minimum {offer.minGuests}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-[1fr_1fr]">
          <PackageImage
            src={offer.cover ?? ""}
            alt={offer.name}
            className="aspect-[4/3] rounded-xl"
          />
          <div className="max-h-[55vh] overflow-y-auto">
            <p className="text-sm leading-relaxed text-[#68766e]">
              {offer.description ?? offer.summary}
            </p>
            <h3 className="mt-5 font-heading text-lg font-semibold text-[#283c32]">
              Included menu
            </h3>
            <ul className="mt-2 divide-y divide-[#edf0eb]">
              {offer.menu?.map((item) => (
                <li key={item.itemId ?? item.id ?? item.name} className="py-3">
                  <p className="font-medium text-[#3d5144]">{item.name}</p>
                  <p className="text-xs text-[#78867d]">{item.foodCategory}</p>
                  <p className="mt-1 text-sm text-[#68766e]">{item.description}</p>
                </li>
              ))}
            </ul>
            {offer.additionalInfo && (
              <p className="mt-4 rounded-xl bg-[#f7f8f6] p-4 text-sm text-[#68766e]">
                {offer.additionalInfo}
              </p>
            )}
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Close preview</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ManagerPackages() {
  const account = useDashboardAccount();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<EditorState>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ManagedPackage | null>(null);

  useEffect(() => {
    if (search.trim() === query) return;
    const timeout = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [search, query]);

  const packages = useQuery({
    queryKey: ["manager", "packages", account.user.id, { query, archived, page }],
    queryFn: ({ signal }) => listManagerPackages({ q: query, archived, page, pageSize, signal }),
    enabled: account.role === "Manager",
    retry: false,
  });
  const categories = useQuery(categoryQuery);
  const detail = useQuery({
    queryKey: ["manager", "package", account.user.id, editor?.id],
    queryFn: ({ signal }) => getManagedPackage(editor!.id!, signal),
    enabled: !!editor?.id && account.role === "Manager",
    retry: false,
  });
  const preview = useQuery({
    queryKey: ["manager", "package", account.user.id, previewId],
    queryFn: ({ signal }) => getManagedPackage(previewId!, signal),
    enabled: !!previewId && !archived && account.role === "Manager",
    retry: false,
  });

  const previewOffer = archived
    ? packages.data?.data.find((offer) => offer.id === previewId)
    : preview.data;

  function withCategory(offer: ManagedPackage) {
    const category =
      offer.category ?? categories.data?.find((item) => item.id === offer.categoryId);
    return { ...offer, category };
  }

  function invalidatePackages() {
    void queryClient.invalidateQueries({ queryKey: ["manager", "packages", account.user.id] });
    void queryClient.invalidateQueries({ queryKey: ["manager", "package", account.user.id] });
    void queryClient.invalidateQueries({ queryKey: ["analytics", account.user.id] });
    for (const key of ["packages", "package", "wishlist"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  }

  const save = useMutation({
    mutationFn: ({ id, version, input }: { id?: string; version?: number; input: PackageInput }) =>
      saveManagedPackage(id, version, input),
    onSuccess: () => {
      setEditor(null);
      toast.success("Package saved.");
      invalidatePackages();
    },
    onError: (error) => {
      toast.error(
        error instanceof ManagerPackagesError
          ? error.message
          : "Couldn’t save your package. Please try again.",
      );
    },
  });
  const availability = useMutation({
    mutationFn: ({ offer, next }: { offer: ManagedPackage; next: boolean }) =>
      setManagedPackageAvailability(offer, next),
    onSuccess: (offer) => {
      toast.success(offer.available ? "Package is available for new bookings." : "Package paused.");
      invalidatePackages();
    },
    onError: (error) =>
      toast.error(
        error instanceof ManagerPackagesError
          ? error.message
          : "Couldn’t update availability. Please try again.",
      ),
  });
  const archive = useMutation({
    mutationFn: (offer: ManagedPackage) => archiveManagedPackage(offer),
    onSuccess: (_, offer) => {
      setArchiveTarget(null);
      const rows = packages.data?.data;
      if (page > 1 && rows?.length === 1 && rows[0]?.id === offer.id) setPage(page - 1);
      toast.success("Package archived. Existing booking records are unchanged.");
      invalidatePackages();
    },
    onError: (error) =>
      toast.error(
        error instanceof ManagerPackagesError
          ? error.message
          : "Couldn’t archive this package. Please try again.",
      ),
  });

  if (account.role !== "Manager") return null;

  if (editor) {
    if (editor.id && (detail.isPending || !detail.data)) {
      return (
        <section className="mx-auto max-w-5xl">
          <Button variant="ghost" onClick={() => setEditor(null)} className="mb-4 -ml-3">
            <ArrowLeft aria-hidden="true" /> Back to packages
          </Button>
          {detail.isError ? (
            <div role="alert" className="rounded-2xl border border-[#e7e9e4] bg-white p-6">
              <p className="text-sm text-[#53645a]">
                {detail.error instanceof ManagerPackagesError
                  ? detail.error.message
                  : "Couldn’t load this package. Please try again."}
              </p>
              <Button className="mt-4" variant="outline" onClick={() => void detail.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            <p role="status" className="py-10 text-sm text-muted-foreground">
              Loading package details…
            </p>
          )}
        </section>
      );
    }
    return (
      <PackageEditor
        key={editor.id ?? "new"}
        offer={editor.id ? detail.data : undefined}
        saving={save.isPending}
        onCancel={() => setEditor(null)}
        onSave={(version, input) => save.mutate({ id: editor.id, version, input })}
      />
    );
  }

  return (
    <section className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
            Manager workspace
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-[2.4rem]">
            Package management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Create complete catering offers, maintain their embedded menus, and control availability
            for future bookings.
          </p>
        </div>
        {!archived && (
          <Button onClick={() => setEditor({})}>
            <Plus aria-hidden="true" /> Create package
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="relative block">
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#89958d]"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Search your packages"
            aria-label="Search your packages"
            className="pl-10"
          />
        </label>
        <div className="flex items-center gap-2">
          <Button
            variant={archived ? "outline" : "secondary"}
            aria-pressed={!archived}
            onClick={() => {
              setArchived(false);
              setPage(1);
            }}
          >
            Active packages
          </Button>
          <Button
            variant={archived ? "secondary" : "outline"}
            aria-pressed={archived}
            onClick={() => {
              setArchived(true);
              setPage(1);
            }}
          >
            <Archive aria-hidden="true" /> Archived
          </Button>
        </div>
      </div>

      {packages.isPending ? (
        <p role="status" className="py-12 text-center text-sm text-muted-foreground">
          Loading your packages…
        </p>
      ) : packages.isError ? (
        <section role="alert" className="rounded-2xl border border-[#e7e9e4] bg-white p-6">
          <p className="text-sm text-[#53645a]">
            {packages.error instanceof ManagerPackagesError
              ? packages.error.message
              : "Couldn’t load your packages."}
          </p>
          <Button className="mt-4" variant="outline" onClick={() => void packages.refetch()}>
            Try again
          </Button>
        </section>
      ) : packages.data.data.length === 0 ? (
        <section className="rounded-2xl border border-[#e7e9e4] bg-white px-5 py-8 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
          <EmptyState
            icon={archived ? Archive : PackageOpen}
            title={
              archived
                ? "No archived packages"
                : query
                  ? "No packages match your search"
                  : "Your package collection starts here"
            }
            description={
              archived
                ? "Archived offers stay out of discovery while their booking history remains preserved."
                : query
                  ? "Try another search, or clear the search to see all your offers."
                  : "Create a complete offer with its price, guest requirements, photos and included menu."
            }
          >
            {!archived &&
              (query ? (
                <Button variant="outline" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              ) : (
                <Button onClick={() => setEditor({})}>
                  <Plus aria-hidden="true" /> Create your first package
                </Button>
              ))}
          </EmptyState>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#68766e]" aria-live="polite">
              <span className="font-semibold text-[#34473c]">{packages.data.meta.total}</span>{" "}
              {packages.data.meta.total === 1 ? "package" : "packages"}
              {query && <> matching “{query}”</>}
              {archived && " · archived"}
            </p>
            {categories.isError && (
              <p role="alert" className="text-xs text-[#8b5a53]">
                Category labels may be unavailable.
              </p>
            )}
          </div>
          <motion.div layout className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {packages.data.data.map((offer) => (
                <PackageCard
                  key={offer.id}
                  offer={withCategory(offer)}
                  archived={archived || offer.archived === true}
                  busy={availability.isPending}
                  onEdit={() => setEditor({ id: offer.id })}
                  onPreview={() => setPreviewId(offer.id)}
                  onAvailability={() => availability.mutate({ offer, next: !offer.available })}
                  onArchive={() => setArchiveTarget(offer)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
          {packages.data.meta.totalPages > 1 && (
            <nav aria-label="Package pages" className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={page <= 1 || packages.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ArrowLeft aria-hidden="true" /> Previous
              </Button>
              <span className="text-sm text-[#68766e] tabular-nums">
                Page {page} of {packages.data.meta.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= packages.data.meta.totalPages || packages.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                Next <ArrowRight aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}

      {previewId && previewOffer && (
        <PackagePreview offer={withCategory(previewOffer)} onClose={() => setPreviewId(null)} />
      )}
      {previewId && !previewOffer && (
        <Dialog open onOpenChange={(open) => !open && setPreviewId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Package preview</DialogTitle>
              <DialogDescription>
                {preview.isError
                  ? preview.error instanceof ManagerPackagesError
                    ? preview.error.message
                    : "Couldn’t load the package preview."
                  : "Loading the latest package details…"}
              </DialogDescription>
            </DialogHeader>
            {preview.isError ? (
              <Button variant="outline" onClick={() => void preview.refetch()}>
                Try again
              </Button>
            ) : (
              <p role="status" className="text-sm text-muted-foreground">
                Loading package details…
              </p>
            )}
          </DialogContent>
        </Dialog>
      )}

      <Dialog open={!!archiveTarget} onOpenChange={(open) => !open && setArchiveTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive this package?</DialogTitle>
            <DialogDescription>
              {archiveTarget
                ? `“${archiveTarget.name}” will be removed from discovery and new bookings. Existing bookings keep their original price, menu and history.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl bg-[#f7f8f6] p-4 text-sm leading-relaxed text-[#68766e]">
            Archiving is safer than deleting: the package can no longer be edited, but past event
            records are preserved.
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={archive.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              loading={archive.isPending}
              disabled={!archiveTarget}
              onClick={() => archiveTarget && archive.mutate(archiveTarget)}
            >
              <Archive aria-hidden="true" /> Archive package
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
