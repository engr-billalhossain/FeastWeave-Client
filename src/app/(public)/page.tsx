import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  ChefHat,
  ClipboardList,
  CreditCard,
  ListChecks,
  ReceiptText,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import chef from "@/assets/home/chef.webp";
import service from "@/assets/home/service.webp";
import { Categories } from "@/components/home/categories";
import { Featured } from "@/components/home/featured";
import { Hero } from "@/components/home/hero";
import { Kicker } from "@/components/home/kicker";
import { Testimonials } from "@/components/home/testimonials";
import { Button } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";

const steps = [
  {
    icon: Utensils,
    title: "Choose a menu",
    detail: "Compare dishes, prices and minimum guest counts across catering packages.",
  },
  {
    icon: CalendarDays,
    title: "Request your date",
    detail: "Share the venue, guest count and any dietary requirements with your caterer.",
  },
  {
    icon: ChefHat,
    title: "Get confirmation",
    detail: "Your caterer checks availability and lets you know if they can take your booking.",
  },
  {
    icon: CreditCard,
    title: "Pay after service",
    detail: "Enjoy the meal with your guests. Settle the agreed total once service is complete.",
  },
];

const benefits = [
  {
    icon: BadgeCheck,
    title: "Approved partners",
    detail: "Only authorized catering businesses can publish menus.",
  },
  {
    icon: ClipboardList,
    title: "Menus to compare",
    detail: "See the mains, sides and extras in each package.",
  },
  {
    icon: ReceiptText,
    title: "Clear pricing",
    detail: "Check the rate and minimum guest count together.",
  },
  {
    icon: ListChecks,
    title: "Booking control",
    detail: "You can cancel while a request is pending.",
  },
  {
    icon: ShieldCheck,
    title: "Payment protection",
    detail: "Payment is due only after your event is complete.",
  },
];

function BookingSteps() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="booking-title"
      className="public-container grid items-center gap-10 py-16 md:grid-cols-[.9fr_1fr] lg:gap-24 lg:py-28"
    >
      <Reveal className="order-last mx-auto w-full max-w-[31rem] rounded-t-[50%_44%] rounded-b-2xl border border-gold/45 p-2 md:order-first">
        <div className="relative aspect-[1.2] overflow-hidden rounded-t-[50%_44%] rounded-b-lg md:aspect-[4/5]">
          <Image
            src={service}
            alt="A chef putting the finishing touches on a row of dishes"
            fill
            sizes="(min-width: 768px) 44vw, 90vw"
            className="object-cover object-[center_65%]"
          />
        </div>
      </Reveal>
      <div>
        <Reveal>
          <Kicker>How it works</Kicker>
          <h2 id="booking-title" className="mt-4 editorial text-4xl sm:text-5xl">
            From menu to <em className="font-normal text-gold">table</em>
          </h2>
        </Reveal>
        <Stagger role="list" interval={0.09} className="mt-6 divide-y divide-forest/15">
          {steps.map(({ icon: Icon, title, detail }, i) => (
            <StaggerItem
              role="listitem"
              key={title}
              className="flex items-start gap-5 py-5 sm:gap-7"
            >
              <span className="font-display text-2xl text-gold italic" aria-hidden="true">
                0{i + 1}
              </span>
              <div className="flex-1">
                <h3 className="font-heading text-lg font-bold text-forest">{title}</h3>
                <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {detail}
                </p>
              </div>
              <Icon aria-hidden="true" strokeWidth={1.35} className="mt-1 size-6 text-forest" />
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function Benefits() {
  return (
    <section aria-labelledby="benefits-title" className="bg-forest py-16 text-ivory sm:py-20">
      <div className="public-container">
        <Reveal>
          <h2
            id="benefits-title"
            className="text-center font-display text-4xl tracking-tight sm:text-5xl"
          >
            Why <em className="text-champagne">FeastWeave?</em>
          </h2>
        </Reveal>
        <Stagger className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-champagne/25">
          {benefits.map(({ icon: Icon, title, detail }) => (
            <StaggerItem key={title} className="flex gap-5 sm:block sm:text-center lg:px-4">
              <Icon
                className="size-8 shrink-0 text-champagne sm:mx-auto sm:mb-5"
                strokeWidth={1.4}
                aria-hidden="true"
              />
              <div>
                <h3 className="font-display text-xl">{title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-ivory/80 sm:mx-auto">
                  {detail}
                </p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function PartnerInvitation() {
  return (
    <section
      aria-labelledby="partner-title"
      className="public-container grid items-center gap-8 border-t py-16 md:grid-cols-[1.18fr_1fr] lg:gap-20 lg:py-24"
    >
      <Reveal>
        <Kicker>For caterers</Kicker>
        <h2
          id="partner-title"
          className="mt-4 max-w-[18ch] editorial text-4xl sm:text-5xl lg:text-[3.5rem]"
        >
          Bring your cooking to <em className="font-normal text-gold">more tables.</em>
        </h2>
        <p className="mt-6 max-w-md leading-relaxed text-pretty text-muted-foreground">
          Tell us about your kitchen, your signature dishes and the events you cater. We’ll help you
          get started on FeastWeave.
        </p>
        <Button asChild className="mt-8 min-h-13 gap-3 rounded-full px-6">
          <Link href="/contact#partners">
            Become a Catering Partner <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </Reveal>
      <Reveal className="relative aspect-[1.5] overflow-hidden rounded-2xl md:aspect-[1.2]">
        <Image
          src={chef}
          alt="A chef carefully plating a dish with fresh herbs"
          fill
          sizes="(min-width: 768px) 46vw, 100vw"
          className="object-cover object-[center_80%]"
        />
      </Reveal>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Categories />
      <Featured />
      <BookingSteps />
      <Benefits />
      <Testimonials />
      <PartnerInvitation />
    </>
  );
}
