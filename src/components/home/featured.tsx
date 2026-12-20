"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import paneer from "@/assets/home/paneer.webp";
import { PackageCard, PackageGrid, PackageSkeletons } from "@/components/catalogue/package-card";
import { Retry } from "@/components/catalogue/retry";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/motion";
import { packageQuery } from "@/lib/catalogue";
import { cn } from "@/lib/utils";
import { Kicker } from "./kicker";

export function Featured() {
  const query = useQuery(packageQuery({ featured: true, pageSize: 3 }));
  const offers = query.data?.data ?? [];
  const compact = !query.isPending && offers.length <= 1;

  return (
    <section id="featured" aria-labelledby="featured-title" className="bg-secondary/80">
      <div
        className={cn(
          "public-container py-14 sm:py-20",
          compact && "grid items-center gap-9 md:grid-cols-[1fr_1.1fr] lg:gap-24",
        )}
      >
        <Reveal
          className={cn(
            "flex flex-wrap justify-between gap-x-4 gap-y-6",
            compact ? "flex-col items-start" : "mb-9 items-end",
          )}
        >
          <div>
            <Kicker>Menu selection</Kicker>
            <h2 id="featured-title" className="mt-3 editorial text-4xl sm:text-5xl">
              Featured <em className="font-normal text-gold">packages</em>
            </h2>
          </div>
          {query.isError ? (
            <Retry
              message="We couldn’t load featured menus."
              retry={query.refetch}
              pending={query.isFetching}
            />
          ) : (
            compact && (
              <p className="max-w-md leading-relaxed text-pretty text-muted-foreground">
                {offers.length === 0
                  ? "There are no featured menus at the moment. Share your date, guest count and favourite dishes with us to start planning."
                  : "Take a closer look at the dishes, serving details and price per guest before choosing a menu for your event."}
              </p>
            )
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button asChild className="rounded-full px-6">
              <Link href="/packages">
                All packages <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            {compact && !offers.length && (
              <Button
                asChild
                variant="link"
                className="group px-0 no-underline hover:text-gold hover:no-underline"
              >
                <Link href="/contact">
                  Plan an event
                  <ArrowRight
                    aria-hidden="true"
                    className="transition-transform motion-safe:group-hover:translate-x-1"
                  />
                </Link>
              </Button>
            )}
          </div>
        </Reveal>
        {query.isPending ? (
          <PackageSkeletons />
        ) : offers.length === 0 ? (
          <Reveal className="relative aspect-[1.7] overflow-hidden rounded-2xl">
            <Image
              src={paneer}
              alt="Paneer curry served with steamed rice and flatbread"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </Reveal>
        ) : offers.length === 1 ? (
          <Reveal className="max-w-md justify-self-center">
            <PackageCard offer={offers[0]!} />
          </Reveal>
        ) : (
          <PackageGrid offers={offers} />
        )}
      </div>
    </section>
  );
}
