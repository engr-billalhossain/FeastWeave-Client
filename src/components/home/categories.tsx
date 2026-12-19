"use client";

import { useId, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import wedding from "@/assets/home/wedding.webp";
import corporate from "@/assets/home/corporate.webp";
import birthday from "@/assets/home/birthday.webp";
import garden from "@/assets/home/garden.webp";
import family from "@/assets/home/family.webp";
import banquet from "@/assets/home/banquet.webp";
import reception from "@/assets/home/reception.webp";
import paneer from "@/assets/home/paneer.webp";
import { CategoryIcon } from "@/components/catalogue/category-icons";
import { Retry } from "@/components/catalogue/retry";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryQuery } from "@/lib/catalogue";
import { cn } from "@/lib/utils";
import { Kicker } from "./kicker";

// These are search suggestions when the catalogue has no active categories.
const occasions = [
  { label: "Weddings", term: "Wedding", photo: wedding, match: /wedding|bridal|banquet/i },
  {
    label: "Corporate",
    term: "Corporate",
    photo: corporate,
    match: /corporate|office|conference/i,
  },
  { label: "Birthdays", term: "Birthday", photo: birthday, match: /birthday|cake|dessert/i },
  { label: "Outdoor", term: "Outdoor", photo: garden, match: /outdoor|garden|picnic/i },
  { label: "Family", term: "Family", photo: family, match: /family|lunch|breakfast|brunch/i },
];

const generalPhotos = [reception, banquet, paneer, family, corporate];
const columns = [
  "",
  "grid-cols-1",
  "grid-cols-2",
  "sm:grid-cols-3",
  "md:grid-cols-4",
  "sm:grid-cols-6 lg:grid-cols-5",
];

type Tile = {
  label: string;
  href: string;
  photo: StaticImageData;
  description?: string;
  image?: string | null;
  icon?: string | null;
};

function CategoryCard({ card, count }: { card: Tile; count: number }) {
  const { label, href, photo, description, image, icon } = card;
  const [failed, setFailed] = useState<string | null>(null);
  const remote = image && image !== failed ? image : null;
  const descriptionId = useId();
  return (
    <Link
      href={href}
      aria-label={label}
      aria-describedby={description ? descriptionId : undefined}
      className="group relative isolate flex h-full min-h-48 flex-col justify-end gap-5 overflow-hidden rounded-2xl bg-forest p-4 text-ivory shadow-card transition-[translate,box-shadow] duration-300 hover:shadow-lg motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1 sm:min-h-60 lg:min-h-72 lg:p-5"
    >
      <Image
        src={remote ?? photo}
        alt=""
        fill
        sizes={count === 1 ? "100vw" : count === 2 ? "50vw" : "(min-width: 1024px) 32vw, 60vw"}
        unoptimized={!!remote}
        onError={remote ? () => setFailed(remote) : undefined}
        className="absolute -z-20 object-cover transition-transform duration-700 motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
      />
      <span className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/35 to-black/5" />
      {icon && (
        <span className="mb-auto grid size-9 place-items-center rounded-full bg-ivory/95 text-forest shadow-sm sm:size-10">
          <CategoryIcon name={icon} className="size-5" />
        </span>
      )}
      <span>
        <span className="flex items-center justify-between gap-1 font-display text-xl leading-tight tracking-tight wrap-anywhere max-[370px]:text-lg lg:text-2xl xl:text-[1.7rem]">
          <span className="line-clamp-3">{label}</span>
          <ArrowUpRight
            aria-hidden="true"
            className="size-4 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 max-[370px]:hidden lg:size-5"
          />
        </span>
        {description && (
          <span
            id={descriptionId}
            className="mt-2 line-clamp-2 max-w-prose text-xs leading-relaxed wrap-anywhere text-ivory/95 sm:text-sm"
          >
            {description}
          </span>
        )}
      </span>
    </Link>
  );
}

export function Categories() {
  const query = useQuery(categoryQuery);
  const popular = query.data?.slice(0, 5) ?? [];
  const cards: Tile[] = popular.length
    ? popular.map(({ id, name, image, icon, description }, index) => ({
        label: name,
        href: "/packages?categoryId=" + encodeURIComponent(id),
        image,
        icon,
        description,
        photo: occasions.find(({ match }) => match.test(name))?.photo ?? generalPhotos[index]!,
      }))
    : occasions.map(({ label, term, photo }) => ({
        label,
        href: "/packages?q=" + term,
        photo,
      }));
  return (
    <section
      id="occasions"
      aria-labelledby="categories-title"
      className="public-container py-14 sm:py-[4.5rem] lg:py-20"
    >
      <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-9">
        <div>
          <Kicker>{popular.length ? "Popular categories" : "Catering categories"}</Kicker>
          <h2 id="categories-title" className="mt-3 editorial text-4xl sm:text-5xl">
            Explore by{" "}
            <em className="font-normal text-gold">{popular.length ? "category" : "occasion"}</em>
          </h2>
        </div>
        <Link
          href="/packages"
          className="group inline-flex min-h-11 items-center gap-3 text-sm font-semibold text-primary underline decoration-gold/55 underline-offset-8 hover:text-gold"
        >
          View all packages{" "}
          <ArrowRight
            className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </Reveal>

      {query.isPending ? (
        <div role="status" className="grid grid-cols-2 gap-4 sm:grid-cols-6 lg:grid-cols-5">
          <span className="sr-only">Loading catering categories</span>
          {occasions.map(({ term }, index) => (
            <Skeleton
              key={term}
              className={cn(
                "h-48 rounded-2xl max-sm:last:col-span-full sm:h-60 lg:h-72",
                index < 3 ? "sm:max-lg:col-span-2" : "sm:max-lg:col-span-3",
              )}
            />
          ))}
        </div>
      ) : (
        <Stagger
          interval={0.075}
          className={cn("grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5", columns[cards.length])}
        >
          {cards.map((card, i) => (
            <StaggerItem
              key={card.href}
              className={cn(
                "min-w-0",
                cards.length % 2 === 1 && "max-sm:last:col-span-full",
                cards.length === 5 && (i < 3 ? "sm:max-lg:col-span-2" : "sm:max-lg:col-span-3"),
              )}
            >
              <CategoryCard card={card} count={cards.length} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
      {query.isError && (
        <div className="mt-4">
          <Retry
            message="Showing occasion searches while categories are unavailable."
            retry={query.refetch}
            pending={query.isFetching}
          />
        </div>
      )}
    </section>
  );
}
