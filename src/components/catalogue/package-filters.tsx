"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Check, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicCategory } from "@/lib/catalogue";
import { priceInput, priceMinor, type MarketplaceFilters } from "@/lib/package-search";
import { CategoryIcon } from "./category-icons";
import { Retry } from "./retry";

type Selection = Pick<MarketplaceFilters, "categoryId" | "minPriceMinor" | "maxPriceMinor">;
export type FilterProps = {
  filters: Selection;
  categories: UseQueryResult<PublicCategory[]>;
  apply: (values: Selection) => void;
  reset: () => void;
};

function CategoryOptions({ categories, filters }: Pick<FilterProps, "categories" | "filters">) {
  const options: PublicCategory[] = [
    { id: "", name: "All categories" },
    ...(categories.data ?? []),
  ];
  const selected = filters.categoryId ?? "";
  if (!options.some(({ id }) => id === selected)) {
    options.push({
      id: selected,
      name: categories.isPending ? "Loading category…" : "Selected category",
    });
  }
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-heading text-sm font-bold text-forest">Category</legend>
      <div className="grid max-h-72 gap-0.5 overflow-y-auto overscroll-contain p-0.5">
        {options.map(({ id, name, icon }) => (
          <label
            key={id}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 has-checked:bg-secondary has-checked:font-semibold has-checked:text-forest has-focus-visible:ring-2 has-focus-visible:ring-forest"
          >
            <input
              type="radio"
              name="categoryId"
              value={id}
              defaultChecked={selected === id}
              className="peer sr-only"
            />
            {id ? (
              <CategoryIcon name={icon ?? "utensils"} className="size-[18px] shrink-0" />
            ) : (
              <LayoutGrid aria-hidden="true" className="size-[18px] shrink-0" />
            )}
            <span className="flex-1 wrap-anywhere">{name}</span>
            <Check aria-hidden="true" className="invisible size-4 shrink-0 peer-checked:visible" />
          </label>
        ))}
        {categories.isPending &&
          [1, 2, 3].map((key) => <Skeleton key={key} className="my-2 h-6 w-3/4" />)}
      </div>
      {categories.isError && (
        <Retry
          message="Categories are unavailable."
          retry={categories.refetch}
          pending={categories.isFetching}
        />
      )}
    </fieldset>
  );
}

export function FilterForm({ categories, filters, apply, reset }: FilterProps) {
  const errorId = useId();
  const [error, setError] = useState<{ field: string; message: string }>();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const min = priceMinor(String(values.get("min")));
    const max = priceMinor(String(values.get("max")));
    if (min === null || max === null || (min !== undefined && max !== undefined && min > max)) {
      const field = min === null ? "min" : "max";
      setError({
        field,
        message:
          min === null || max === null
            ? "Enter a non-negative price with up to two decimal places."
            : "Maximum price must be at least the minimum.",
      });
      form.querySelector<HTMLInputElement>('[name="' + field + '"]')?.focus();
      return;
    }
    setError(undefined);
    apply({
      categoryId: String(values.get("categoryId") || "") || undefined,
      minPriceMinor: min,
      maxPriceMinor: max,
    });
  }

  return (
    <form
      aria-label="Package filters"
      onSubmit={submit}
      onReset={() => {
        setError(undefined);
        reset();
      }}
      className="grid min-w-0 gap-5"
    >
      <div className="flex items-center justify-between gap-2 border-b pb-3 max-lg:mr-10">
        <h2 className="flex items-center gap-2.5 font-heading text-lg font-bold text-forest">
          <SlidersHorizontal className="size-5" aria-hidden="true" /> Filters
        </h2>
        <button
          type="reset"
          className="min-h-11 px-1 text-sm font-medium text-gold underline-offset-4 hover:underline"
        >
          Reset
        </button>
      </div>
      <CategoryOptions categories={categories} filters={filters} />
      <fieldset className="min-w-0">
        <legend className="w-full border-t pt-5 font-heading text-sm font-bold text-forest">
          Price per guest <span className="font-medium text-muted-foreground">(BDT)</span>
        </legend>
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          {(["min", "max"] as const).map((field) => (
            <Input
              key={field}
              name={field}
              aria-label={field === "min" ? "Minimum price" : "Maximum price"}
              placeholder={field === "min" ? "Min" : "Max"}
              inputMode="decimal"
              maxLength={17}
              defaultValue={priceInput(
                field === "min" ? filters.minPriceMinor : filters.maxPriceMinor,
              )}
              aria-invalid={error?.field === field}
              aria-describedby={error ? errorId : undefined}
              onChange={() => setError(undefined)}
              className="rounded-xl px-3 tabular-nums last:col-start-3"
            />
          ))}
          <span
            aria-hidden="true"
            className="col-start-2 row-start-1 text-sm text-muted-foreground"
          >
            –
          </span>
        </div>
        {error && (
          <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">
            {error.message}
          </p>
        )}
      </fieldset>
      <Button type="submit" className="w-full rounded-full">
        Apply filters
      </Button>
    </form>
  );
}

export function MobileFilters(props: FilterProps) {
  const [open, setOpen] = useState(false);
  const { categoryId, minPriceMinor, maxPriceMinor } = props.filters;
  const count =
    Number(Boolean(categoryId)) +
    Number(minPriceMinor !== undefined || maxPriceMinor !== undefined);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [open]);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full border-forest/35 bg-transparent px-4 lg:hidden"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" /> Filters
          {count > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-forest text-xs text-white">
              {count}
            </span>
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent
        side="bottom"
        className="mx-auto max-w-xl gap-0 bg-ivory px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <DrawerTitle className="sr-only">Package filters</DrawerTitle>
        <DrawerDescription className="sr-only">
          Choose a category and price range per guest.
        </DrawerDescription>
        <FilterForm
          {...props}
          apply={(values) => {
            props.apply(values);
            setOpen(false);
          }}
          reset={() => {
            props.reset();
            setOpen(false);
          }}
        />
      </DrawerContent>
    </Drawer>
  );
}
