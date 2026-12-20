"use client";

import { useState, type ReactElement } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Layers, Pencil, Plus, Trash2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { controlStyles, Input, Textarea } from "@/components/ui/input";
import { PhotoPicker } from "@/components/ui/photo-picker";
import { ImageUploadError } from "@/lib/media";
import {
  CategoryError,
  listCategories,
  saveCategory,
  type AdminCategory,
  type CategoryAction,
} from "@/lib/admin-categories";
import { categoryIcons, CategoryIcon } from "./category-icons";
import { Retry } from "./retry";

const adminKey = ["admin", "categories"];
const titles = { create: "Add category", edit: "Edit category", delete: "Delete category" };

function CategoryThumbnail({ category }: { category: AdminCategory }) {
  const [failed, setFailed] = useState<string | null>(null);
  const { image, icon } = category;
  return (
    <span className="relative grid size-11 place-items-center overflow-hidden rounded-full bg-secondary text-primary">
      {image && image !== failed ? (
        <Image
          src={image}
          alt=""
          fill
          unoptimized
          className="object-cover"
          onError={() => setFailed(image)}
        />
      ) : (
        <CategoryIcon name={icon ?? "utensils"} className="size-5" />
      )}
    </span>
  );
}

function CategoryFields({ category }: { category?: AdminCategory }) {
  return (
    <>
      <Field label="Name">
        <Input name="name" defaultValue={category?.name} required maxLength={160} />
      </Field>
      <Field
        label="Slug"
        description={
          category
            ? "Changing this updates the public category URL."
            : "Leave blank to generate from the name."
        }
      >
        <Input
          name="slug"
          defaultValue={category?.slug}
          required={!!category}
          maxLength={160}
          placeholder="garden-dinner"
        />
      </Field>
      <Field label="Description">
        <Textarea
          name="description"
          defaultValue={category?.description}
          required
          maxLength={1000}
        />
      </Field>
      <Field label="Icon">
        <select
          name="icon"
          className={controlStyles}
          defaultValue={category ? (category.icon ?? "") : "utensils"}
        >
          <option value="">No icon</option>
          {categoryIcons.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          name="active"
          defaultChecked={category?.active ?? true}
          className="size-5 accent-primary"
        />
        Show this category and its published packages
      </label>
    </>
  );
}

function CategoryDialog({ action, children }: { action: CategoryAction; children: ReactElement }) {
  const cache = useQueryClient();
  // Keep the version the admin actually reviewed, even across a background list refresh.
  const [editing, setEditing] = useState<CategoryAction | null>(null);
  const [photo, setPhoto] = useState<File | null>();
  const mutation = useMutation({
    mutationFn: (fields: FormData) => saveCategory(editing ?? action, fields, photo),
    onSuccess: () => {
      setPhoto(undefined);
      setEditing(null);
      toast.success(action.mode === "delete" ? "Category deleted" : "Category saved");
      for (const key of ["categories", "packages", "package"]) {
        void cache.invalidateQueries({ queryKey: [key] });
      }
    },
    onSettled: () => cache.invalidateQueries({ queryKey: adminKey }),
  });
  const { mode, category } = editing ?? action;
  const blocked = mode === "delete" && category.packageCount > 0;
  return (
    <Dialog
      open={!!editing}
      onOpenChange={(open) => {
        if (mutation.isPending) return;
        mutation.reset();
        setPhoto(undefined);
        setEditing(open ? action : null);
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titles[mode]}</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {mode !== "delete"
              ? "Choose an icon, upload a photo or use both."
              : blocked
                ? `“${category.name}” has ${category.packageCount} ${category.packageCount === 1 ? "package" : "packages"}. Reassign or archive all packages before deleting this category.`
                : `No current packages use “${category.name}”. Deleting this category cannot be undone.`}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!blocked && !mutation.isPending) mutation.mutate(new FormData(event.currentTarget));
          }}
        >
          {mode !== "delete" && <CategoryFields category={category} />}
          {mode !== "delete" && (
            <PhotoPicker
              label="Category photo"
              current={category?.image}
              disabled={mutation.isPending}
              onChange={setPhoto}
            />
          )}
          {mutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {mutation.error instanceof CategoryError || mutation.error instanceof ImageUploadError
                ? mutation.error.message
                : "Couldn’t confirm this change. Check the latest category list before trying again."}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={mutation.isPending}>
                {blocked ? "Got it" : "Cancel"}
              </Button>
            </DialogClose>
            {!blocked && (
              <Button
                type="submit"
                variant={mode === "delete" ? "destructive" : "default"}
                loading={mutation.isPending}
              >
                {mode === "delete"
                  ? "Delete category"
                  : mutation.isPending && photo
                    ? "Uploading and saving…"
                    : "Save category"}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CategoryManager() {
  const viewer = useDashboardAccount();
  const categories = useQuery({
    queryKey: [...adminKey, viewer.user.id],
    queryFn: ({ signal }) => listCategories(signal),
    enabled: viewer.role === "Admin",
    gcTime: 0,
    retry: false,
  });
  if (viewer.role !== "Admin") return null;

  return (
    <section className="w-full max-w-5xl min-w-0">
      <Link
        href="/dashboard/admin"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> Admin dashboard
      </Link>
      <div className="mt-3 mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="editorial text-4xl sm:text-5xl">Catering categories</h1>
        <CategoryDialog action={{ mode: "create" }}>
          <Button className="rounded-full">
            <Plus aria-hidden="true" /> Add category
          </Button>
        </CategoryDialog>
      </div>
      {categories.isPending ? (
        <p role="status">Loading categories…</p>
      ) : categories.isError ? (
        <Retry
          message="Couldn’t load categories."
          pending={categories.isFetching}
          retry={categories.refetch}
        />
      ) : categories.data.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No categories yet"
          description="Add a category to help guests find the right menu."
        />
      ) : (
        <ul className="divide-y rounded-2xl border bg-card px-5 shadow-card sm:px-7">
          {categories.data.map((category) => (
            <li key={category.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-5">
              <CategoryThumbnail category={category} />
              <div className="w-[calc(100%-4rem)] min-w-0 wrap-anywhere sm:flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-lg font-bold text-forest">{category.name}</h2>
                  <Badge variant={category.active ? "success" : "neutral"}>
                    {category.active ? "Visible" : "Hidden"}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{category.description}</p>
                <p className="mt-1 text-xs text-muted-foreground">/{category.slug}</p>
              </div>
              <span className="mr-auto text-sm tabular-nums">
                {category.packageCount} {category.packageCount === 1 ? "package" : "packages"}
              </span>
              <div className="flex gap-2">
                <CategoryDialog action={{ mode: "edit", category }}>
                  <Button variant="outline" size="sm" aria-label={"Edit " + category.name}>
                    <Pencil aria-hidden="true" /> Edit
                  </Button>
                </CategoryDialog>
                <CategoryDialog action={{ mode: "delete", category }}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    aria-label={"Delete " + category.name}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </CategoryDialog>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
