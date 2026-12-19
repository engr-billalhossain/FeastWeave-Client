"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Utensils } from "lucide-react";
import { detailQuery, formatPrice, type PackageDetails } from "@/lib/catalogue";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Reveal } from "@/components/ui/motion";
import { NumberStepper } from "@/components/ui/number-stepper";
import { Skeleton } from "@/components/ui/skeleton";
import { PackagePhoto } from "./package-card";
import { Retry } from "./retry";

function Estimate({ offer }: { offer: PackageDetails }) {
  const [guests, setGuests] = useState(String(offer.minGuests));
  const count = Number(guests);
  const total = count * offer.unitPriceMinor;
  const max = Math.min(2147483647, Math.floor(Number.MAX_SAFE_INTEGER / offer.unitPriceMinor));
  const valid = Number.isInteger(count) && count >= offer.minGuests && count <= max;
  return (
    <div className="mt-7 rounded-2xl bg-secondary p-5 sm:p-7">
      <p className="mb-5 font-semibold text-forest">
        {formatPrice(offer.unitPriceMinor)} per guest
      </p>
      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
        <Field
          label="Guest count"
          description={"Minimum " + offer.minGuests + " guests"}
          error={!valid ? "Enter a valid whole guest count." : undefined}
        >
          <NumberStepper
            min={offer.minGuests}
            max={max}
            value={guests}
            onValueChange={setGuests}
            incrementLabel="Add one guest"
            decrementLabel="Remove one guest"
          />
        </Field>
        <div className="text-sm font-medium">
          Estimated total
          <p
            aria-live="polite"
            className="mt-2 text-2xl font-semibold wrap-anywhere text-forest tabular-nums"
          >
            {valid ? formatPrice(total) : "—"}
          </p>
        </div>
      </div>
      <Button asChild className="mt-6 rounded-full">
        <Link href="/contact">
          Ask about this menu <ArrowUpRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}

export function PackageView({ packageId }: { packageId: string }) {
  const query = useQuery(detailQuery(packageId));
  if (query.isPending)
    return (
      <div role="status">
        <span className="sr-only">Loading menu</span>
        <Skeleton className="h-96" />
      </div>
    );
  if (query.isError)
    return (
      <Retry
        message="We couldn’t load this menu."
        retry={query.refetch}
        pending={query.isFetching}
      />
    );
  const offer = query.data;
  if (!offer)
    return (
      <EmptyState
        icon={Utensils}
        title="Package unavailable"
        description="This menu is no longer available. Browse the other catering packages."
      />
    );

  return (
    <article className="grid items-start gap-9 wrap-anywhere md:grid-cols-2 lg:gap-16">
      <div>
        <Reveal className="relative aspect-[3/2] overflow-hidden rounded-2xl">
          <PackagePhoto
            src={offer.cover}
            name={offer.name}
            sizes="(min-width: 768px) 48vw, 100vw"
          />
        </Reveal>
        <h2 className="mt-7 editorial text-2xl">{offer.business.name}</h2>
        <p className="mt-3 text-muted-foreground">{offer.business.description}</p>
      </div>
      <div>
        <p className="eyebrow text-gold">{offer.category.name}</p>
        <h1 className="mt-3 editorial text-4xl lg:text-5xl">{offer.name}</h1>
        <p className="mt-5 leading-relaxed text-muted-foreground">{offer.summary}</p>
        <Estimate key={offer.id} offer={offer} />
        <h2 className="mt-9 mb-3 editorial text-3xl">On the menu</h2>
        <ul className="divide-y">
          {offer.menu.map(({ id, name, description, foodCategory, image }) => (
            <li key={id} className="flex items-start gap-4 py-5">
              {image && (
                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg">
                  <PackagePhoto name={name} src={image} sizes="80px" />
                </div>
              )}
              <div>
                <p className="eyebrow text-[10px] text-gold">{foodCategory}</p>
                <h3 className="mt-1 font-semibold text-forest">{name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              </div>
            </li>
          ))}
        </ul>
        {offer.additionalInfo && <p className="border-t py-5 text-sm">{offer.additionalInfo}</p>}
      </div>
    </article>
  );
}
