"use client";

import Form from "next/form";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Search, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, controlStyles } from "@/components/ui/input";
import { categoryQuery, packageQuery } from "@/lib/catalogue";
import { PackageGrid, PackageSkeletons } from "./package-card";
import { Retry } from "./retry";

type Criteria = { q: string; categoryId: string; page: number };

export function Catalogue({ q, categoryId, page }: Criteria) {
  const categories = useQuery(categoryQuery);
  const packages = useQuery(packageQuery({ q, categoryId, page }));
  const filtered = Boolean(q || categoryId || page !== 1);
  const pageLink = (next: number) => ({
    pathname: "/packages",
    query: { q, categoryId, page: next },
  });

  return (
    <>
      <Form
        action="/packages"
        role="search"
        key={JSON.stringify([q, categoryId])}
        className="mt-8 grid items-end gap-4 border-y py-6 sm:grid-cols-[1fr_1fr_auto] lg:grid-cols-[1.5fr_1fr_auto_auto]"
      >
        <Field label="Package name">
          <Input
            type="search"
            name="q"
            maxLength={160}
            defaultValue={q}
            placeholder="Search menus"
          />
        </Field>
        <Field label="Category">
          <select
            key={categories.data ? "ready" : "loading"}
            className={controlStyles}
            name="categoryId"
            defaultValue={categoryId}
          >
            <option value="">All categories</option>
            {categoryId && !categories.data?.some((category) => category.id === categoryId) && (
              <option value={categoryId}>
                {categories.isPending ? "Loading…" : "Selected category"}
              </option>
            )}
            {categories.data?.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" className="rounded-full">
          <Search aria-hidden="true" />
          Search
        </Button>
        {filtered && (
          <Button asChild variant="link" className="px-1">
            <Link href="/packages">Clear filters</Link>
          </Button>
        )}
      </Form>
      {categories.isError && (
        <Retry
          message="Categories are unavailable."
          retry={categories.refetch}
          pending={categories.isFetching}
        />
      )}
      <div className="mt-8">
        {packages.isPending ? (
          <PackageSkeletons />
        ) : packages.isError ? (
          <Retry
            message="We couldn’t load catering packages."
            retry={packages.refetch}
            pending={packages.isFetching}
          />
        ) : (
          <>
            <p role="status" className="mb-5 text-sm text-muted-foreground">
              {packages.data.meta.total} {packages.data.meta.total === 1 ? "package" : "packages"}
              {packages.data.meta.totalPages > 1 &&
                " · Page " + page + " of " + packages.data.meta.totalPages}
            </p>
            {packages.data.data.length ? (
              <PackageGrid offers={packages.data.data} />
            ) : (
              <EmptyState
                icon={Utensils}
                title={filtered ? "No matching menus" : "Menus coming soon"}
                description={
                  filtered
                    ? "Try a different package name or browse all menus."
                    : "Contact us to discuss your date, guest count and menu preferences."
                }
              >
                <Button asChild className="rounded-full">
                  {filtered ? (
                    <Link href="/packages">All packages</Link>
                  ) : (
                    <Link href="/contact">Contact us</Link>
                  )}
                </Button>
              </EmptyState>
            )}
            {packages.data.meta.totalPages > 1 && (
              <nav aria-label="Packages" className="mt-8 flex justify-center gap-4">
                {page > 1 && (
                  <Button variant="outline" asChild className="rounded-full">
                    <Link href={pageLink(page - 1)}>
                      <ArrowLeft aria-hidden="true" />
                      Previous
                    </Link>
                  </Button>
                )}
                {page < packages.data.meta.totalPages && (
                  <Button asChild className="rounded-full">
                    <Link href={pageLink(page + 1)}>
                      Next
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </>
  );
}
