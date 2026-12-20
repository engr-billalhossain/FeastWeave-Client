"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Building2, ChefHat, Info, Utensils } from "lucide-react";
import { detailQuery, formatPrice, type PackageDetails } from "@/lib/catalogue";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/ui/motion";
import { useWideLayout } from "@/components/ui/media-query";
import { BookingSummary, MobileBookingCta } from "./booking-summary";
import { MenuSection } from "./menu-section";
import { PackageGallery } from "./package-gallery";
import { PackageSkeleton } from "./package-skeleton";
import { SavePackage } from "./save-package";
import { Retry } from "./retry";

function Unavailable() {
  return (
    <EmptyState
      icon={Utensils}
      title="This package isn’t available"
      description="It may have been removed or paused by the caterer. Explore the other menus on FeastWeave."
    >
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/packages">
            Browse all packages <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Return home</Link>
        </Button>
      </div>
    </EmptyState>
  );
}

function CateringPartner({ offer }: { offer: PackageDetails }) {
  const initials = offer.business.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <Reveal>
      <section
        aria-labelledby="business-heading"
        className="grid gap-4 rounded-2xl border bg-card p-5 shadow-card sm:grid-cols-[auto_minmax(0,1fr)] sm:p-6"
      >
        <div
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-xl bg-forest font-heading text-lg font-semibold text-ivory"
        >
          {initials}
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 eyebrow text-gold">
            <Building2 className="size-3.5" aria-hidden="true" /> Catering partner
          </p>
          <h2 id="business-heading" className="mt-1 editorial text-2xl">
            {offer.business.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
            {offer.business.description}
          </p>
        </div>
      </section>
    </Reveal>
  );
}

function PackageDetail({ offer }: { offer: PackageDetails }) {
  const [guests, setGuests] = useState(String(offer.minGuests));
  const wide = useWideLayout();

  return (
    <>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-14">
        <div className="grid min-w-0 gap-10">
          <PackageGallery offer={offer} />

          <header>
            <p className="eyebrow text-gold">{offer.category.name}</p>
            <h1 className="mt-3 editorial text-4xl wrap-anywhere sm:text-5xl">{offer.name}</h1>
            <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">{offer.summary}</p>
            <SavePackage id={offer.id} />
            <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-5 border-y py-5">
              <div>
                <dt className="eyebrow text-[10px] text-muted-foreground">Category</dt>
                <dd className="mt-1.5 font-semibold text-forest">{offer.category.name}</dd>
              </div>
              <div>
                <dt className="eyebrow text-[10px] text-muted-foreground">Rate per guest</dt>
                <dd className="mt-1.5 font-semibold wrap-anywhere text-forest tabular-nums">
                  {formatPrice(offer.unitPriceMinor)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow text-[10px] text-muted-foreground">Minimum guests</dt>
                <dd className="mt-1.5 flex items-center gap-1.5 font-semibold text-forest">
                  <ChefHat className="size-4 text-gold" aria-hidden="true" />
                  {offer.minGuests}
                </dd>
              </div>
            </dl>
          </header>

          {!wide && (
            <div>
              <BookingSummary offer={offer} guests={guests} onGuestsChange={setGuests} />
            </div>
          )}

          <Reveal>
            <MenuSection menu={offer.menu} />
          </Reveal>

          {offer.additionalInfo.trim() && (
            <section
              aria-labelledby="additional-heading"
              className="rounded-2xl border bg-secondary/50 p-5 sm:p-6"
            >
              <h2
                id="additional-heading"
                className="flex items-center gap-2 font-heading text-lg font-semibold text-forest"
              >
                <Info className="size-4 text-gold" aria-hidden="true" />
                Additional information
              </h2>
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                {offer.additionalInfo}
              </p>
            </section>
          )}

          <CateringPartner offer={offer} />
        </div>

        {wide && (
          <aside aria-label="Booking" className="hidden lg:block">
            <div className="sticky top-28">
              <BookingSummary offer={offer} guests={guests} onGuestsChange={setGuests} />
            </div>
          </aside>
        )}
      </div>

      {!wide && <MobileBookingCta offer={offer} guests={guests} />}
    </>
  );
}

export function PackageView({ packageId }: { packageId: string }) {
  const query = useQuery(detailQuery(packageId));

  if (query.isPending) return <PackageSkeleton />;
  if (query.isError)
    return (
      <Retry
        message="We couldn’t load this menu."
        retry={query.refetch}
        pending={query.isFetching}
      />
    );
  if (!query.data) return <Unavailable />;

  return <PackageDetail key={query.data.id} offer={query.data} />;
}
