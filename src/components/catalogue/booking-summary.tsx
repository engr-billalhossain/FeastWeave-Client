"use client";

import Link from "next/link";
import { ArrowUpRight, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { NumberStepper } from "@/components/ui/number-stepper";
import { useViewer } from "@/lib/auth-client";
import { bookingHref } from "@/lib/booking";
import { formatPrice, type PackageDetails } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

function maxGuests(unitPriceMinor: number) {
  return Math.min(2147483647, Math.floor(Number.MAX_SAFE_INTEGER / unitPriceMinor));
}

export function estimate(offer: PackageDetails, guests: string) {
  const count = Number(guests);
  const valid =
    Number.isInteger(count) && count >= offer.minGuests && count <= maxGuests(offer.unitPriceMinor);
  return { count, valid, total: valid ? count * offer.unitPriceMinor : 0 };
}

// Only a validated, available offer gets a booking destination. Guests keep the
// selected package through sign-in via the returnTo parameter.
function BookingAction({
  offer,
  size = "default",
  className,
}: {
  offer: PackageDetails;
  size?: "default" | "lg";
  className?: string;
}) {
  const { viewer, pending } = useViewer();
  const href = bookingHref(offer.id, viewer?.role ?? null);
  const styles = cn("rounded-full", className);

  if (pending)
    return (
      <Button size={size} className={styles} disabled>
        Checking access…
      </Button>
    );
  if (!href)
    return (
      <Button size={size} className={styles} disabled>
        {viewer ? "Use a customer account to book" : "Booking unavailable"}
      </Button>
    );

  return (
    <Button asChild size={size} className={styles}>
      <Link href={href}>
        {viewer ? "Book this package" : "Sign in to book"}
        <ArrowUpRight aria-hidden="true" />
      </Link>
    </Button>
  );
}

function GuestEstimate({
  offer,
  guests,
  onGuestsChange,
}: {
  offer: PackageDetails;
  guests: string;
  onGuestsChange: (value: string) => void;
}) {
  const { valid, total } = estimate(offer, guests);
  return (
    <div className="grid gap-5">
      <Field
        label="Guest count"
        description={"Minimum " + offer.minGuests + " guests"}
        error={!valid ? "Enter a valid whole guest count." : undefined}
      >
        <NumberStepper
          min={offer.minGuests}
          max={maxGuests(offer.unitPriceMinor)}
          value={guests}
          onValueChange={onGuestsChange}
          incrementLabel="Add one guest"
          decrementLabel="Remove one guest"
        />
      </Field>
      <div className="text-sm font-medium">
        Estimated total
        <p
          aria-live="polite"
          className="mt-2 text-3xl font-semibold wrap-anywhere text-forest tabular-nums"
        >
          {valid ? formatPrice(total) : "—"}
        </p>
      </div>
    </div>
  );
}

export function BookingSummary({
  offer,
  guests,
  onGuestsChange,
}: {
  offer: PackageDetails;
  guests: string;
  onGuestsChange: (value: string) => void;
}) {
  return (
    <section
      aria-label="Booking summary"
      className="rounded-2xl border bg-card p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start justify-between gap-4 border-b pb-5">
        <div>
          <p className="eyebrow text-gold">Booking summary</p>
          <p className="mt-2 text-2xl font-semibold wrap-anywhere text-forest tabular-nums">
            {formatPrice(offer.unitPriceMinor)}
          </p>
          <p className="text-sm text-muted-foreground">per guest</p>
        </div>
        <p className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-forest">
          <UsersRound className="size-4 text-gold" aria-hidden="true" />
          Min. {offer.minGuests} {offer.minGuests === 1 ? "guest" : "guests"}
        </p>
      </div>
      <div className="mt-5">
        <GuestEstimate offer={offer} guests={guests} onGuestsChange={onGuestsChange} />
      </div>
      <div className="mt-6">
        <BookingAction offer={offer} className="w-full" />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        The total is an estimate. You’ll confirm the event date, venue and final guest count in the
        next step.
      </p>
    </section>
  );
}

export function MobileBookingCta({ offer, guests }: { offer: PackageDetails; guests: string }) {
  const { valid, total } = estimate(offer, guests);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-4 py-3 shadow-[0_-8px_24px_rgba(23,63,53,0.08)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Estimated total</p>
          <p
            aria-live="polite"
            className="truncate text-lg font-semibold wrap-anywhere text-forest tabular-nums"
          >
            {valid ? formatPrice(total) : "—"}
          </p>
        </div>
        <BookingAction offer={offer} size="lg" />
      </div>
    </div>
  );
}
