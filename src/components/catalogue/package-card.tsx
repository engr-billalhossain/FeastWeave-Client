"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ConciergeBell, UsersRound } from "lucide-react";
import { HoverLift, Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice, type PackageSummary } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

export function PackagePhoto({
  src,
  name,
  sizes,
  className,
  eager = false,
}: {
  src: string | null;
  name: string;
  sizes: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return src && src !== failed ? (
    <Image
      src={src}
      alt={name}
      fill
      sizes={sizes}
      unoptimized
      loading={eager ? "eager" : undefined}
      onError={() => setFailed(src)}
      className={cn(
        "object-cover transition-transform duration-700 motion-safe:group-hover:scale-105",
        className,
      )}
    />
  ) : (
    <div
      role="img"
      aria-label="No photo available"
      className="flex h-full items-center justify-center bg-secondary"
    >
      <div className="grid aspect-square h-[57%] place-items-center rounded-full border border-forest/15 outline outline-offset-4 outline-forest/10">
        <ConciergeBell
          aria-hidden="true"
          size="58%"
          strokeWidth={0.85}
          className="text-forest/55"
        />
      </div>
    </div>
  );
}

export function PackageCard({ offer }: { offer: PackageSummary }) {
  return (
    <HoverLift className="h-full">
      <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-card transition-shadow focus-within:ring-2 focus-within:ring-primary hover:shadow-md">
        <Reveal className="relative aspect-[3/2] shrink-0 overflow-hidden bg-secondary">
          <PackagePhoto
            src={offer.cover}
            name={offer.name}
            sizes="(min-width: 1024px) 400px, (min-width: 640px) 46vw, 95vw"
          />
          <p className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-ivory/95 px-3 py-1.5 text-xs font-semibold text-forest shadow-sm">
            {offer.category.name}
          </p>
        </Reveal>
        <div className="flex flex-1 flex-col p-5 pb-4">
          <h3 className="line-clamp-2 editorial text-[1.4rem] leading-tight font-semibold wrap-anywhere">
            {offer.name}
          </h3>
          <p className="mt-2 mb-4 line-clamp-2 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
            {offer.summary}
          </p>
          <p className="mt-auto flex items-center gap-2 pb-4 text-[13px] text-muted-foreground">
            <UsersRound className="size-4 text-gold" aria-hidden="true" />
            Min. {offer.minGuests} {offer.minGuests === 1 ? "guest" : "guests"}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
            <p className="min-w-0">
              <strong className="block font-heading text-lg leading-tight font-extrabold wrap-anywhere text-primary tabular-nums">
                {formatPrice(offer.unitPriceMinor)}
              </strong>{" "}
              per guest
            </p>
            <Link
              className="flex min-h-11 items-center gap-1.5 rounded-sm text-[13px] font-semibold text-forest group-hover:text-gold after:absolute after:inset-0"
              href={"/packages/" + offer.id}
            >
              View details<span className="sr-only"> for {offer.name}</span>
              <ArrowUpRight
                className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </article>
    </HoverLift>
  );
}

function grid(marketplace: boolean) {
  return cn(
    "grid auto-rows-fr gap-6 sm:grid-cols-2",
    marketplace ? "min-[1180px]:grid-cols-3 lg:gap-5 xl:gap-6" : "lg:grid-cols-3",
  );
}

export function PackageGrid({
  offers,
  marketplace = false,
}: {
  offers: PackageSummary[];
  marketplace?: boolean;
}) {
  return (
    <Stagger className={grid(marketplace)} interval={marketplace ? 0.035 : 0.085}>
      {offers.map((offer) => (
        <StaggerItem key={offer.id} className="min-w-0">
          <PackageCard offer={offer} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export function PackageSkeletons({ marketplace = false }: { marketplace?: boolean }) {
  return (
    <div role="status" className={grid(marketplace)}>
      <span className="sr-only">Loading catering packages</span>
      {Array.from({ length: marketplace ? 6 : 3 }, (_, item) => (
        <div
          key={item}
          className={cn(
            "overflow-hidden rounded-2xl border bg-card",
            !marketplace && item === 1 && "hidden sm:block",
            !marketplace && item === 2 && "hidden lg:block",
            marketplace && item >= 2 && "hidden sm:block",
          )}
        >
          <Skeleton className="aspect-[3/2] rounded-none" />
          <div className="space-y-4 p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/5" />
            <div className="flex justify-between border-t pt-4">
              <Skeleton className="h-9 w-1/3" />
              <Skeleton className="h-9 w-1/3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
