"use client";

import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { Retry } from "@/components/catalogue/retry";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { testimonialQuery } from "@/lib/catalogue";
import { Kicker } from "./kicker";

export function Testimonials() {
  const query = useQuery(testimonialQuery);
  if (query.isPending)
    return (
      <div role="status" className="public-container py-12">
        <span className="sr-only">Loading testimonials</span>
        <Skeleton className="h-32" />
      </div>
    );
  if (query.isError)
    return (
      <div className="public-container py-6">
        <Retry
          message="Customer feedback is unavailable."
          retry={query.refetch}
          pending={query.isFetching}
        />
      </div>
    );
  if (!query.data.length) return null;

  return (
    <section
      aria-labelledby="testimonials-title"
      className="public-container border-t py-16 sm:py-20"
    >
      <Reveal>
        <Kicker>Guest book</Kicker>
        <h2 className="mt-3 editorial text-4xl sm:text-5xl" id="testimonials-title">
          From our hosts
        </h2>
      </Reveal>
      <Stagger className="mt-10 grid gap-10 md:auto-cols-fr md:grid-flow-col">
        {query.data.map(({ id, feedback, rating }) => (
          <StaggerItem key={id}>
            <figure className="max-w-3xl">
              <div className="flex gap-1 text-gold">
                <span className="sr-only">{rating} out of 5 stars</span>
                {Array.from({ length: rating }, (_, i) => (
                  <Star key={i} aria-hidden="true" className="size-4 fill-current" />
                ))}
              </div>
              <blockquote className="mt-5 font-display text-2xl leading-relaxed wrap-anywhere text-primary">
                “{feedback}”
              </blockquote>
              <figcaption className="mt-5 text-sm text-muted-foreground">
                Verified customer
              </figcaption>
            </figure>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
