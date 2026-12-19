import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ClipboardCheck, Handshake, UtensilsCrossed } from "lucide-react";

import gardenSupper from "@/assets/garden-supper.webp";
import chef from "@/assets/home/chef.webp";
import service from "@/assets/home/service.webp";
import { Button } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";

export const metadata = {
  title: "About Us | FeastWeave",
  description:
    "Learn how FeastWeave brings event hosts and local caterers together with clear menus, guest minimums and pricing per person.",
};

const steps = [
  {
    icon: UtensilsCrossed,
    title: "Start with the food",
    copy: "Browse local menus by occasion, category and price per guest. Each offer shows what is included and the minimum number of guests.",
  },
  {
    icon: ClipboardCheck,
    title: "Compare the terms",
    copy: "Read the full menu, the serving details and the rate before you ask. The terms you see are the terms carried into your request.",
  },
  {
    icon: Handshake,
    title: "Make the request",
    copy: "Send your date and guest count. The caterer checks availability and confirms; payment comes after the event.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="flex-1">
      <section className="public-container grid items-center gap-10 py-14 md:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-20">
        <Stagger className="max-w-xl">
          <StaggerItem>
            <p className="eyebrow text-gold">About us</p>
          </StaggerItem>
          <StaggerItem>
            <h1 className="mt-4 editorial text-4xl sm:text-5xl lg:text-[3.4rem]">
              A place at the table for every occasion.
            </h1>
          </StaggerItem>
          <StaggerItem>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              FeastWeave brings event hosts and local caterers together in one calm, clear place —
              from a family lunch to a wedding reception.
            </p>
          </StaggerItem>
          <StaggerItem>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              We believe planning food for a gathering should feel generous, not confusing. Start
              with the dishes you want to share, the people you are inviting and a budget you can
              see. Everything else follows from there.
            </p>
          </StaggerItem>
          <StaggerItem className="mt-8 flex flex-wrap gap-3">
            <Button asChild className="rounded-full">
              <Link href="/packages">
                Explore catering services <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/contact">Talk to our team</Link>
            </Button>
          </StaggerItem>
        </Stagger>
        <Reveal className="relative">
          <Image
            src={gardenSupper}
            alt="A candlelit garden dinner table laid with flowers and a shared platter of rice and roasted chicken"
            className="aspect-[4/5] w-full rounded-2xl object-cover shadow-card md:aspect-[3/4]"
            sizes="(min-width: 1280px) 560px, (min-width: 768px) 42vw, 90vw"
            priority
          />
          <p className="mt-3 text-sm text-muted-foreground">
            Good food makes room for the conversations that matter.
          </p>
        </Reveal>
      </section>

      <section className="border-y border-border/70 bg-secondary/40">
        <div className="public-container grid gap-10 py-14 lg:grid-cols-2 lg:items-center lg:gap-20 lg:py-20">
          <Reveal>
            <p className="eyebrow text-gold">Why we exist</p>
            <h2 className="mt-3 editorial text-3xl sm:text-4xl">
              Clear choices, shared around the table.
            </h2>
            <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground">
              <p>
                Planning an event means balancing a guest list, a venue and a budget. Finding a
                caterer used to mean chasing quotes and guessing what a price included. We wanted a
                better starting point: published menus, a visible minimum guest count and a cost per
                person you can compare.
              </p>
              <p>
                When you request a package, those terms stay with the booking while the caterer
                checks your date. You see what was offered, and payment comes only after the event
                has been delivered. No surprise charges, no guessing.
              </p>
            </div>
          </Reveal>
          <Reveal className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <Image
              src={service}
              alt="A chef finishing individual plates in a catering kitchen"
              className="aspect-[5/4] w-full rounded-2xl object-cover shadow-card sm:aspect-[4/3] lg:aspect-[16/8]"
              sizes="(min-width: 1024px) 520px, (min-width: 640px) 45vw, 90vw"
            />
            <figure className="rounded-2xl border bg-card p-6 shadow-card">
              <blockquote className="editorial text-xl leading-snug">
                “The best part of an event is seeing people come back for another helping.”
              </blockquote>
              <figcaption className="mt-4 text-sm text-muted-foreground">
                The idea behind every FeastWeave listing.
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section className="public-container py-14 lg:py-20">
        <Reveal>
          <p className="eyebrow text-gold">How it works</p>
          <h2 className="mt-3 editorial text-3xl sm:text-4xl">From browsing to booking</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
            Three small steps keep the process understandable for hosts and fair to the people who
            cook and serve the food.
          </p>
        </Reveal>
        <Stagger className="mt-10 grid gap-5 md:grid-cols-3" interval={0.075}>
          {steps.map(({ icon: Icon, title, copy }) => (
            <StaggerItem
              key={title}
              className="h-full rounded-2xl border bg-card p-6 shadow-card md:p-7"
            >
              <Icon className="size-7 text-gold" strokeWidth={1.5} aria-hidden="true" />
              <h3 className="mt-5 editorial text-2xl">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{copy}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="bg-forest-deep py-14 text-ivory lg:py-20">
        <div className="public-container grid items-center gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
          <Reveal>
            <p className="eyebrow text-champagne">For catering partners</p>
            <h2 className="mt-3 editorial text-3xl text-ivory sm:text-4xl">
              Bring your kitchen to more gatherings.
            </h2>
            <p className="mt-5 max-w-xl leading-relaxed text-ivory/85">
              Run a catering business? Tell us about your service area, a sample menu and the number
              of guests you can serve. We will explain how listings, requests and payments work
              before you decide anything.
            </p>
            <Button asChild variant="secondary" className="mt-8 rounded-full">
              <Link href="/contact#partners">
                Become a partner <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          </Reveal>
          <Reveal>
            <Image
              src={chef}
              alt="A chef carefully finishing a plated dish in a professional kitchen"
              className="aspect-[4/3] w-full rounded-2xl object-cover shadow-card lg:aspect-[5/4]"
              sizes="(min-width: 1024px) 520px, 90vw"
            />
            <p className="mt-3 text-sm text-ivory/70">
              Partnership enquiries never grant account access by themselves.
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
