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
}: {
  src: string | null;
  name: string;
  sizes: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return src && src !== failed ? (
    <Image
      src={src}
      alt={name}
      fill
      sizes={sizes}
      unoptimized
      onError={() => setFailed(src)}
      className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
    />
  ) : (
    <div
      role="img"
      aria-label="No photo available"
      className="flex h-full items-center justify-center bg-secondary"
    >
      <ConciergeBell aria-hidden="true" size="34%" strokeWidth={0.65} className="text-forest/45" />
    </div>
  );
}

export function PackageCard({ offer }: { offer: PackageSummary }) {
  return (
    <HoverLift className="h-full">
      <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-card transition-shadow focus-within:ring-2 focus-within:ring-primary hover:shadow-md">
        <Reveal className="relative aspect-[3/2] overflow-hidden bg-secondary">
          <PackagePhoto
            src={offer.cover}
            name={offer.name}
            sizes="(min-width: 1024px) 400px, (min-width: 640px) 46vw, 95vw"
          />
        </Reveal>
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="eyebrow text-[10px] wrap-anywhere text-gold">{offer.category.name}</p>
          <h3 className="mt-2 editorial text-2xl wrap-anywhere">{offer.name}</h3>
          <p className="mt-3 mb-5 line-clamp-3 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
            {offer.summary}
          </p>
          <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-t pt-4 text-sm text-muted-foreground">
            <p>
              <strong className="text-lg font-semibold text-primary tabular-nums">
                {formatPrice(offer.unitPriceMinor)}
              </strong>{" "}
              / guest
            </p>
            <span className="flex items-center gap-1.5 text-xs">
              <UsersRound className="size-4" aria-hidden="true" />
              Min. {offer.minGuests} guests
            </span>
          </div>
          <Link
            className="mt-3 -mb-1 flex min-h-11 items-center justify-between rounded-sm text-sm font-semibold text-forest group-hover:text-gold after:absolute after:inset-0"
            href={"/packages/" + offer.id}
          >
            View details<span className="sr-only"> for {offer.name}</span>
            <ArrowUpRight className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </HoverLift>
  );
}

const grid = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";
export function PackageGrid({ offers }: { offers: PackageSummary[] }) {
  return (
    <Stagger className={grid} interval={0.085}>
      {offers.map((offer) => (
        <StaggerItem key={offer.id}>
          <PackageCard offer={offer} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export function PackageSkeletons() {
  return (
    <div role="status" className={grid}>
      <span className="sr-only">Loading catering packages</span>
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className={cn(
            "space-y-4",
            item === 2 && "hidden sm:block",
            item === 3 && "hidden lg:block",
          )}
        >
          <Skeleton className="aspect-[3/2] rounded-2xl" />
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}
