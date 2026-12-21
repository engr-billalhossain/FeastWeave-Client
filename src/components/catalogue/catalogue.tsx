"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, SearchX } from "lucide-react";
import banquet from "@/assets/home/banquet.webp";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryQuery, packageQuery } from "@/lib/catalogue";
import { packagesHref, readPackageFilters, type MarketplaceFilters } from "@/lib/package-search";
import { FilterForm, MobileFilters } from "./package-filters";
import { PackageSkeletons } from "./package-card";
import { ActiveFilters, PackageResults } from "./package-results";

function Banner({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden bg-forest-deep">
      <div className="absolute inset-0 -z-10 sm:left-1/4 lg:left-[36%]">
        <Image
          src={banquet}
          alt=""
          fill
          sizes="(min-width: 1024px) 64vw, 100vw"
          loading="eager"
          fetchPriority="high"
          className="object-cover object-[50%_48%]"
        />
        <div className="absolute inset-0 bg-linear-to-r from-forest-deep/95 via-forest-deep/70 to-forest-deep/30 sm:from-forest-deep sm:via-forest-deep/50 sm:to-forest-deep/5 lg:via-forest-deep/15" />
      </div>
      <div className="public-container py-8 sm:py-10 lg:py-11">
        <h1 className="font-display text-[clamp(2rem,8.8vw,3.625rem)] leading-[1.1] font-medium tracking-[-0.04em] text-ivory">
          Catering <em className="font-normal text-champagne">packages</em>
        </h1>
        <div className="mt-6 max-w-[31rem]">{children}</div>
      </div>
    </div>
  );
}

const layout =
  "public-container grid flex-1 content-start gap-7 pt-6 pb-16 sm:pt-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8 lg:pt-10 xl:grid-cols-[16rem_minmax(0,1fr)] xl:gap-10";

export function CatalogueSkeleton() {
  return (
    <>
      <Banner>
        <Skeleton className="h-14 rounded-full bg-white/80" />
      </Banner>
      <div className={layout}>
        <Skeleton className="hidden h-96 rounded-2xl lg:block" />
        <div>
          <Skeleton className="mb-6 h-11 w-48" />
          <PackageSkeletons marketplace />
        </div>
      </div>
    </>
  );
}

export function Catalogue({ basePath = "/packages" }: { basePath?: string } = {}) {
  const search = useSearchParams().toString();
  const filters = useMemo(() => readPackageFilters(new URLSearchParams(search)), [search]);
  if (!filters)
    return (
      <div className="public-container py-16">
        <EmptyState
          icon={SearchX}
          title="Check your package filters"
          description="This link contains an invalid filter or page. Start again with all packages."
        >
          <Button asChild className="rounded-full">
            <Link href="/packages">Clear filters</Link>
          </Button>
        </EmptyState>
      </div>
    );
  return <Marketplace filters={filters} basePath={basePath} />;
}

function Marketplace({ filters, basePath }: { filters: MarketplaceFilters; basePath: string }) {
  const categories = useQuery(categoryQuery);
  const packages = useQuery(packageQuery(filters));
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [resetKey, setResetKey] = useState(0);
  const { q, categoryId, minPriceMinor, maxPriceMinor, sort } = filters;
  const hasFilters = Boolean(
    q || categoryId || minPriceMinor !== undefined || maxPriceMinor !== undefined,
  );

  // The URL owns applied filters. Restore the search field on back/forward without
  // taking focus away from someone typing through a debounced update.
  useEffect(() => {
    if (input.current && input.current.value.trim() !== (filters.q ?? "")) {
      input.current.value = filters.q ?? "";
    }
    return () => clearTimeout(timer.current);
  }, [filters]);

  function change(patch: Partial<MarketplaceFilters>, replace = false) {
    clearTimeout(timer.current);
    const search = input.current?.value.trim() || undefined;
    const href = packagesHref({ ...filters, page: 1, q: search, ...patch }, basePath);
    if (href === window.location.pathname + window.location.search) return;
    // App Router synchronizes native history with useSearchParams. TanStack Query
    // can fetch the new page without an extra server component navigation.
    if (replace) window.history.replaceState(null, "", href);
    else window.history.pushState(null, "", href);
  }

  function reset() {
    clearTimeout(timer.current);
    if (input.current) input.current.value = "";
    setResetKey((key) => key + 1);
    if (window.location.search) window.history.pushState(null, "", basePath);
  }

  function goToPage(page: number) {
    change({ page });
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView?.({ block: "start" });
  }

  const controls = { filters, categories, apply: change, reset };
  const meta = packages.data?.meta;
  return (
    <>
      <Banner>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            change({});
          }}
          className="flex h-14 items-center gap-3 rounded-full bg-card pr-1.5 pl-5 text-forest shadow-lg focus-within:ring-2 focus-within:ring-champagne focus-within:ring-offset-2 focus-within:ring-offset-forest"
        >
          <Search className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.7} />
          <input
            ref={input}
            type="search"
            name="q"
            aria-label="Search packages by name"
            placeholder="Search packages by name"
            maxLength={160}
            defaultValue={q}
            className="h-full min-w-0 flex-1 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:outline-none sm:text-sm"
            onChange={() => {
              clearTimeout(timer.current);
              timer.current = setTimeout(() => change({}, true), 350);
            }}
          />
          <Button type="submit" aria-label="Search" size="icon">
            <ArrowRight aria-hidden="true" />
          </Button>
        </form>
      </Banner>

      <div className={layout}>
        <aside
          aria-label="Filter packages"
          className="sticky top-28 hidden max-h-[calc(100dvh-8rem)] self-start overflow-y-auto overscroll-contain border-r pr-5 pl-1 lg:block xl:pr-7"
        >
          <FilterForm
            key={JSON.stringify([categoryId, minPriceMinor, maxPriceMinor, resetKey])}
            {...controls}
          />
        </aside>
        <section
          ref={results}
          tabIndex={-1}
          aria-label="Package results"
          className="min-w-0 scroll-mt-4 focus-visible:ring-0 focus-visible:outline-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3">
            <MobileFilters {...controls} />
            <div
              role="status"
              aria-atomic="true"
              className="order-last w-full text-sm text-muted-foreground sm:order-none sm:w-auto sm:flex-1"
            >
              {meta ? (
                <>
                  <span className="font-heading text-base font-bold text-forest tabular-nums">
                    {meta.total.toLocaleString("en-GB")} {meta.total === 1 ? "package" : "packages"}
                  </span>
                  {meta.totalPages > 1 && meta.page <= meta.totalPages && (
                    <span className="ml-3 border-l border-forest/20 pl-3">
                      Page {meta.page} of {meta.totalPages}
                    </span>
                  )}
                </>
              ) : packages.isPending ? (
                <Skeleton className="h-6 w-32" />
              ) : null}
            </div>
            <div className="flex min-h-12 items-center gap-1.5 rounded-full border border-forest/20 bg-white/80 py-1 pr-1 pl-4 text-sm shadow-sm transition-colors focus-within:border-forest/40 focus-within:ring-2 focus-within:ring-gold/40 focus-within:ring-offset-2 hover:border-forest/35 max-sm:pl-1.5">
              <span className="hidden text-muted-foreground md:inline">Sort by</span>
              <Select
                aria-label="Sort by"
                value={sort ?? "recent"}
                placeholder="Recently updated"
                options={[
                  { value: "recent", label: "Recently updated" },
                  { value: "priceAsc", label: "Price low to high" },
                  { value: "priceDesc", label: "Price high to low" },
                ]}
                className="min-h-10 w-auto min-w-[12rem] rounded-full border-0 bg-transparent py-2 pr-3 pl-2 font-semibold text-forest shadow-none hover:border-transparent focus:border-transparent"
                onValueChange={(value) => {
                  change({
                    sort: value === "priceAsc" || value === "priceDesc" ? value : undefined,
                  });
                }}
              />
            </div>
          </div>
          <ActiveFilters
            filters={filters}
            categories={categories.data}
            change={change}
            reset={reset}
          />
          <div className="mt-5 sm:mt-6">
            <PackageResults
              packages={packages}
              filtered={hasFilters}
              goToPage={goToPage}
              reset={reset}
            />
          </div>
        </section>
      </div>
    </>
  );
}
