"use client";

import Image from "next/image";
import Link from "next/link";
import type { UseQueryResult } from "@tanstack/react-query";
import { ArrowUpRight, ChevronLeft, ChevronRight, SearchX, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import chef from "@/assets/home/chef.webp";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { usePrefersReducedMotion } from "@/components/ui/motion";
import { formatPrice, type PublicCategory, type PackagePage } from "@/lib/catalogue";
import type { MarketplaceFilters } from "@/lib/package-search";
import { PackageGrid, PackageSkeletons } from "./package-card";
import { Retry } from "./retry";

type Patch = Partial<MarketplaceFilters>;

export function ActiveFilters({
  filters,
  categories,
  change,
  reset,
}: {
  filters: MarketplaceFilters;
  categories?: PublicCategory[];
  change: (patch: Patch) => void;
  reset: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const { q, categoryId, minPriceMinor: min, maxPriceMinor: max } = filters;
  const chips: { label: string; remove: Patch }[] = [];
  if (q) chips.push({ label: "“" + q + "”", remove: { q: undefined } });
  if (categoryId)
    chips.push({
      label: categories?.find((item) => item.id === categoryId)?.name ?? "Selected category",
      remove: { categoryId: undefined },
    });
  if (min !== undefined)
    chips.push({ label: "From " + formatPrice(min), remove: { minPriceMinor: undefined } });
  if (max !== undefined)
    chips.push({ label: "Up to " + formatPrice(max), remove: { maxPriceMinor: undefined } });

  return (
    <div className="flex flex-wrap items-center gap-x-2 empty:hidden [&:not(:empty)]:mt-3">
      <AnimatePresence initial={false}>
        {chips.map(({ label, remove }) => (
          <motion.button
            key={Object.keys(remove)[0]}
            type="button"
            aria-label={"Remove " + label}
            layout={reduced ? false : "position"}
            initial={reduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -3 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            onClick={() => change(remove)}
            className="group flex min-h-11 max-w-full min-w-0 items-center rounded-full"
          >
            <span className="flex min-w-0 items-center gap-2 rounded-full bg-secondary px-3.5 py-2 text-left text-[13px] font-medium text-forest transition-colors group-hover:bg-forest group-hover:text-white">
              <span className="truncate">{label}</span>
              <X className="size-3.5 shrink-0" aria-hidden="true" />
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
      {chips.length > 0 && (
        <Button variant="link" size="sm" className="px-2 text-gold" onClick={reset}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

type PageChange = (page: number) => void;

function Pagination({
  page,
  totalPages,
  goToPage,
}: {
  page: number;
  totalPages: number;
  goToPage: PageChange;
}) {
  const start = Math.max(1, Math.min(page - 1, totalPages - 2));
  const pages = Array.from({ length: Math.min(3, totalPages) }, (_, i) => start + i);
  function number(value: number) {
    return (
      <Button
        key={value}
        variant={page === value ? "default" : "ghost"}
        size="icon"
        aria-label={"Page " + value}
        aria-current={page === value ? "page" : undefined}
        onClick={() => goToPage(value)}
      >
        {value}
      </Button>
    );
  }
  return (
    <nav
      aria-label="Package pages"
      className="mt-10 flex flex-wrap items-center justify-center gap-1 border-t pt-7 sm:gap-2"
    >
      <Button
        aria-label="Previous page"
        variant="outline"
        size="icon"
        disabled={page === 1}
        onClick={() => goToPage(page - 1)}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      {start > 1 && (
        <div className="hidden items-center gap-2 sm:flex">
          {number(1)}
          {start > 2 && <span aria-hidden="true">…</span>}
        </div>
      )}
      {pages.map(number)}
      {start + 2 < totalPages && (
        <div className="hidden items-center gap-2 sm:flex">
          {start + 3 < totalPages && <span aria-hidden="true">…</span>}
          {number(totalPages)}
        </div>
      )}
      <Button
        aria-label="Next page"
        variant="outline"
        size="icon"
        disabled={page === totalPages}
        onClick={() => goToPage(page + 1)}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}

function EmptyCatalogue() {
  return (
    <div className="grid overflow-hidden rounded-2xl border border-forest/10 bg-secondary sm:grid-cols-[1.15fr_1fr]">
      <div className="self-center p-7 sm:p-9 xl:p-12">
        <h2 className="editorial text-3xl xl:text-4xl">Menus coming soon</h2>
        <p className="mt-4 max-w-sm text-pretty text-muted-foreground">
          Planning an event? Tell us your date, guest count and favourite dishes so we can help you
          plan the menu.
        </p>
        <Button asChild className="mt-6 rounded-full">
          <Link href="/contact">
            Contact us <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="relative -order-1 h-44 sm:order-last sm:h-auto sm:min-h-80">
        <Image
          src={chef}
          alt="A chef plating a dish"
          fill
          sizes="(min-width: 640px) 40vw, 100vw"
          className="object-cover object-[center_68%]"
        />
      </div>
    </div>
  );
}

export function PackageResults({
  packages,
  filtered,
  goToPage,
  reset,
}: {
  packages: UseQueryResult<PackagePage>;
  filtered: boolean;
  goToPage: PageChange;
  reset: () => void;
}) {
  if (packages.isPending) return <PackageSkeletons marketplace />;
  if (packages.isError)
    return (
      <div className="rounded-2xl border bg-card p-6">
        <Retry
          message="We couldn’t load catering packages."
          retry={packages.refetch}
          pending={packages.isFetching}
        />
      </div>
    );
  const { data, meta } = packages.data;
  if (!data.length) {
    if (!filtered && !meta.total) return <EmptyCatalogue />;
    return (
      <EmptyState
        className="rounded-2xl border bg-card py-16"
        icon={SearchX}
        title={meta.total ? "This page is empty" : "No matching menus"}
        description={
          meta.total
            ? "Return to the first page to see the available packages."
            : "Try another package name, category or price range."
        }
      >
        <Button className="rounded-full" onClick={meta.total ? () => goToPage(1) : reset}>
          {meta.total ? "First page" : "All packages"}
        </Button>
      </EmptyState>
    );
  }
  return (
    <>
      <PackageGrid marketplace offers={data} />
      {meta.totalPages > 1 && (
        <Pagination page={meta.page} totalPages={meta.totalPages} goToPage={goToPage} />
      )}
    </>
  );
}
