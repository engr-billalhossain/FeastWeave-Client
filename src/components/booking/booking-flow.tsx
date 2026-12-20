"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch, type FieldPath, type Resolver } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  MapPin,
  Phone,
  ReceiptText,
  Sparkles,
  UsersRound,
  Utensils,
} from "lucide-react";

import { useViewer } from "@/lib/auth-client";
import {
  bookingResultSchema,
  bookingSchema,
  BookingRequestError,
  dhakaToday,
  estimateTotal,
  eventTypes,
  maxGuests,
  submitBooking,
  type BookingFields,
  type BookingResult,
} from "@/lib/booking";
import { detailQuery, formatPrice, type PackageDetails } from "@/lib/catalogue";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { controlStyles, Input, Textarea } from "@/components/ui/input";
import { NumberStepper } from "@/components/ui/number-stepper";
import { usePrefersReducedMotion } from "@/components/ui/motion";
import { Retry } from "@/components/catalogue/retry";

const steps = [
  { label: "Event details", hint: "When and where" },
  { label: "Your contact", hint: "How we reach you" },
  { label: "Review", hint: "Confirm and send" },
] as const;

const eventFields: (keyof BookingFields)[] = ["eventType", "eventDate", "guestCount", "venue"];
const contactFields: (keyof BookingFields)[] = ["contact", "specialRequirements"];

function freshKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "fw-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}
function keyName(packageId: string) {
  return "feastweave:booking:" + packageId;
}
function readKey(packageId: string) {
  try {
    return typeof sessionStorage === "undefined"
      ? null
      : sessionStorage.getItem(keyName(packageId));
  } catch {
    return null;
  }
}
function storeKey(packageId: string, key: string) {
  try {
    sessionStorage.setItem(keyName(packageId), key);
  } catch {
    // Private browsing can block storage. The in-memory key still protects
    // repeated submissions in this tab.
  }
}
function clearKey(packageId: string) {
  try {
    sessionStorage.removeItem(keyName(packageId));
  } catch {
    // No stored key to clear.
  }
}

function Stepper({ step, onSelect }: { step: number; onSelect: (index: number) => void }) {
  const reduced = usePrefersReducedMotion();
  return (
    <ol aria-label="Booking steps" className="relative grid grid-cols-3 gap-2 sm:gap-5">
      {steps.map((item, index) => {
        const active = index === step;
        const complete = index < step;
        return (
          <li key={item.label} className="relative min-w-0">
            {index > 0 && (
              <motion.span
                aria-hidden="true"
                className="absolute top-5 -left-3 hidden h-px w-6 bg-border sm:block"
                initial={false}
                animate={{
                  scaleX: complete || active ? 1 : 0.4,
                  opacity: complete || active ? 1 : 0.5,
                }}
                transition={reduced ? { duration: 0 } : { duration: 0.25 }}
                style={{ originX: 0 }}
              />
            )}
            <button
              type="button"
              disabled={index > step}
              aria-current={active ? "step" : undefined}
              onClick={() => index < step && onSelect(index)}
              className={cn(
                "flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left transition-colors sm:px-3",
                index > step ? "cursor-default" : "hover:bg-secondary/70",
              )}
            >
              <motion.span
                layout={!reduced}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full border text-sm font-semibold tabular-nums",
                  active && "border-primary bg-primary text-primary-foreground",
                  complete && "border-forest bg-forest text-ivory",
                  !active && !complete && "border-input bg-card text-muted-foreground",
                )}
              >
                {complete ? <Check aria-hidden="true" className="size-4" /> : index + 1}
              </motion.span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block truncate text-[13px] font-semibold sm:text-sm",
                    active || complete ? "text-forest" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </span>
                <span className="hidden truncate text-xs text-muted-foreground sm:block">
                  {item.hint}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function GuestLimit({ offer }: { offer: PackageDetails }) {
  return (
    <div className="mt-6 rounded-xl bg-secondary/70 p-4 text-sm leading-relaxed text-muted-foreground">
      <p className="flex items-center gap-2 font-semibold text-forest">
        <UsersRound className="size-4 text-gold" aria-hidden="true" /> Minimum {offer.minGuests}{" "}
        {offer.minGuests === 1 ? "guest" : "guests"}
      </p>
      <p className="mt-1.5">
        The rate of {formatPrice(offer.unitPriceMinor)} per guest and this menu are copied into your
        booking when you send the request.
      </p>
    </div>
  );
}

function MenuPreview({ offer }: { offer: PackageDetails }) {
  return (
    <ul className="mt-3 grid gap-2">
      {offer.menu.map((item) => (
        <li key={item.id} className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium text-forest">{item.name}</span>
          <span className="text-xs tracking-wide text-muted-foreground uppercase">
            {item.foodCategory}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Estimate({ offer, guests }: { offer: PackageDetails; guests: string }) {
  const { valid, total } = estimateTotal(offer, guests);
  return (
    <section
      aria-label="Estimated price"
      className="rounded-2xl border bg-card p-5 shadow-card sm:p-6"
    >
      <p className="eyebrow text-gold">Live estimate</p>
      <h2 className="mt-2 text-lg font-semibold wrap-anywhere text-forest">{offer.name}</h2>
      <dl className="mt-5 grid gap-3 border-y py-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Rate per guest</dt>
          <dd className="font-semibold wrap-anywhere text-forest tabular-nums">
            {formatPrice(offer.unitPriceMinor)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Guests</dt>
          <dd className="font-semibold text-forest tabular-nums">
            {valid ? estimateTotal(offer, guests).count : "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Menu items</dt>
          <dd className="font-semibold text-forest tabular-nums">{offer.menu.length}</dd>
        </div>
      </dl>
      <p className="mt-5 text-sm font-medium">Estimated total</p>
      <p
        aria-live="polite"
        className="mt-1 text-3xl font-semibold wrap-anywhere text-forest tabular-nums"
      >
        {valid ? formatPrice(total) : "—"}
      </p>
      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold" />
        The exact total is fixed when you submit. Nothing is charged when you request service.
      </p>
      <div className="mt-6">
        <p className="eyebrow text-muted-foreground">Included menu</p>
        <MenuPreview offer={offer} />
      </div>
    </section>
  );
}

function focusHeading(element: HTMLElement | null) {
  element?.focus();
}

function Success({ booking }: { booking: BookingResult }) {
  return (
    <section
      aria-labelledby="booking-success"
      className="mx-auto max-w-2xl rounded-2xl border bg-card p-6 text-center shadow-card sm:p-10"
    >
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-forest text-ivory">
        <CheckCircle2 aria-hidden="true" className="size-8" />
      </div>
      <p id="booking-success" className="mt-6 eyebrow text-gold">
        Request received
      </p>
      <h1 className="mt-3 editorial text-4xl" tabIndex={-1} ref={focusHeading}>
        Your booking is pending
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        We’ve saved the package, menu and price exactly as you saw them. The catering partner will
        confirm availability. No payment is due now.
      </p>
      <dl className="mx-auto mt-8 grid max-w-md gap-3 rounded-xl bg-secondary/70 p-5 text-left text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Booking reference</dt>
          <dd className="font-semibold wrap-anywhere text-forest">{booking.reference}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Fixed total</dt>
          <dd className="font-semibold wrap-anywhere text-forest tabular-nums">
            {formatPrice(booking.snapshot.totalMinor)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Status</dt>
          <dd className="font-semibold text-forest">{booking.bookingStatus}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Guests</dt>
          <dd className="font-semibold text-forest tabular-nums">{booking.guestCount}</dd>
        </div>
      </dl>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild className="rounded-full">
          <Link href="/dashboard/customer/bookings">View my bookings</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/packages">Explore more packages</Link>
        </Button>
      </div>
    </section>
  );
}

function Flow({ offer, onRefresh }: { offer: PackageDetails; onRefresh: () => void }) {
  const { viewer } = useViewer();
  const queries = useQueryClient();
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const [idempotencyKey, setIdempotencyKey] = useState(() => readKey(offer.id) ?? freshKey());
  const [booking, setBooking] = useState<BookingResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [staleTerms, setStaleTerms] = useState(false);

  const schema = useMemo(() => bookingSchema(offer), [offer]);
  const form = useForm<BookingFields>({
    resolver: zodResolver(schema) as unknown as Resolver<BookingFields>,
    mode: "onTouched",
    defaultValues: {
      eventType: "",
      eventDate: "",
      guestCount: String(offer.minGuests),
      venue: "",
      contact: "",
      specialRequirements: "",
    },
  });
  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = form;
  const values = useWatch({ control });
  const guests = values.guestCount ?? "";

  useEffect(() => {
    storeKey(offer.id, idempotencyKey);
  }, [offer.id, idempotencyKey]);

  useEffect(() => {
    const count = Number(getValues("guestCount"));
    if (!Number.isSafeInteger(count) || count < offer.minGuests) {
      setValue("guestCount", String(offer.minGuests), { shouldValidate: true });
    }
  }, [getValues, offer.minGuests, setValue]);

  async function advance() {
    const fields = (step === 0 ? eventFields : contactFields) as FieldPath<BookingFields>[];
    if (await trigger(fields, { shouldFocus: true })) setStep(step + 1);
  }

  const send = handleSubmit(async (values) => {
    setSubmitError(null);
    setStaleTerms(false);
    try {
      const result = await submitBooking(offer, values, idempotencyKey);
      const parsed = bookingResultSchema.parse(result);
      setBooking(parsed);
      clearKey(offer.id);
      if (viewer) {
        for (const key of ["notifications", "customer-bookings", "analytics"]) {
          void queries.invalidateQueries({ queryKey: [key, viewer.user.id] });
        }
      }
      toast.success("Booking request received.");
    } catch (error) {
      if (error instanceof BookingRequestError) {
        setSubmitError(error.message);
        for (const [name, messages] of Object.entries(error.fields)) {
          if (messages[0])
            setError(name as FieldPath<BookingFields>, { type: "server", message: messages[0] });
        }
        if (error.code === "OFFER_CHANGED" || error.code === "IDEMPOTENCY_CONFLICT") {
          setStaleTerms(error.code === "OFFER_CHANGED");
          // Show the current rate and menu before another request is attempted.
          onRefresh();
          const next = freshKey();
          setIdempotencyKey(next);
          storeKey(offer.id, next);
        }
      } else {
        setSubmitError("We couldn’t send your request. Check your connection and try again.");
      }
    }
  });

  if (booking) return <Success booking={booking} />;

  return (
    <>
      <header className="mb-8">
        <p className="eyebrow text-gold">Request service</p>
        <h1 className="mt-3 editorial text-4xl wrap-anywhere sm:text-5xl">Plan your event</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">
          Three short steps. We’ll check that the current rate and menu are still available when you
          send your request.
        </p>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <div className="min-w-0">
          <div className="rounded-2xl border bg-card px-4 py-4 shadow-card sm:px-6">
            <Stepper step={step} onSelect={setStep} />
          </div>
          <form
            noValidate
            onSubmit={(event) => {
              if (step === 2) return send(event);
              event.preventDefault();
              void advance();
            }}
            className="mt-6 rounded-2xl border bg-card p-5 shadow-card sm:p-7"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={reduced ? false : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: -16 }}
                transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
              >
                {step === 0 && (
                  <div className="grid gap-5">
                    <h2 className="editorial text-2xl">Tell us about the event</h2>
                    <Field label="Event type" error={errors.eventType?.message}>
                      <select
                        id="eventType"
                        className={controlStyles}
                        {...register("eventType")}
                        required
                      >
                        <option value="">Choose an event type</option>
                        {eventTypes.map((value) => (
                          <option key={value} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field
                      label="Event date"
                      description="Choose a date after today (Dhaka time)."
                      error={errors.eventDate?.message}
                    >
                      <Input type="date" min={dhakaToday()} {...register("eventDate")} required />
                    </Field>
                    <Controller
                      name="guestCount"
                      control={control}
                      render={({ field }) => (
                        <Field
                          label="Guest count"
                          description={`Minimum ${offer.minGuests} guests`}
                          error={errors.guestCount?.message}
                        >
                          <NumberStepper
                            id="guestCount"
                            name={field.name}
                            ref={field.ref}
                            min={offer.minGuests}
                            max={maxGuests(offer.unitPriceMinor)}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            incrementLabel="Add one guest"
                            decrementLabel="Remove one guest"
                            required
                          />
                        </Field>
                      )}
                    />
                    <Field label="Event location" error={errors.venue?.message}>
                      <Input
                        {...register("venue")}
                        placeholder="Venue name, area and city"
                        maxLength={500}
                        required
                      />
                    </Field>
                    <GuestLimit offer={offer} />
                  </div>
                )}

                {step === 1 && (
                  <div className="grid gap-5">
                    <h2 className="editorial text-2xl" tabIndex={-1} ref={focusHeading}>
                      How can we reach you?
                    </h2>
                    {viewer && (
                      <p className="rounded-xl bg-secondary/70 p-4 text-sm text-muted-foreground">
                        Requesting as{" "}
                        <span className="font-semibold text-forest">{viewer.user.name}</span>. Your
                        account email stays private to the catering partner.
                      </p>
                    )}
                    <Field
                      label="Contact number"
                      description="The caterer uses this number to confirm availability."
                      error={errors.contact?.message}
                    >
                      <Input
                        type="tel"
                        autoComplete="tel"
                        placeholder="+88017XXXXXXXX"
                        {...register("contact")}
                        required
                      />
                    </Field>
                    <Field
                      label="Special requirements"
                      description="Plain text only. Dietary notes and setup requests belong here."
                      error={errors.specialRequirements?.message}
                    >
                      <Textarea
                        {...register("specialRequirements")}
                        placeholder="For example, label vegetarian dishes."
                        maxLength={2000}
                      />
                    </Field>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Instructions never change the price or the included menu.
                    </p>
                  </div>
                )}

                {step === 2 && (
                  <div className="grid gap-5">
                    <h2 className="editorial text-2xl" tabIndex={-1} ref={focusHeading}>
                      Review your request
                    </h2>
                    <dl className="grid gap-x-8 gap-y-4 rounded-xl border p-4 text-sm sm:grid-cols-2 sm:p-5">
                      <div className="flex items-start gap-3">
                        <CalendarDays
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-gold"
                        />
                        <div>
                          <dt className="text-muted-foreground">Event</dt>
                          <dd className="mt-0.5 font-semibold text-forest">{values.eventType}</dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold" />
                        <div>
                          <dt className="text-muted-foreground">Date</dt>
                          <dd className="mt-0.5 font-semibold text-forest">{values.eventDate}</dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <UsersRound
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-gold"
                        />
                        <div>
                          <dt className="text-muted-foreground">Guests</dt>
                          <dd className="mt-0.5 font-semibold text-forest tabular-nums">
                            {guests}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold" />
                        <div>
                          <dt className="text-muted-foreground">Location</dt>
                          <dd className="mt-0.5 font-semibold wrap-anywhere text-forest">
                            {values.venue}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold" />
                        <div>
                          <dt className="text-muted-foreground">Contact</dt>
                          <dd className="mt-0.5 font-semibold wrap-anywhere text-forest">
                            {values.contact}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Utensils aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold" />
                        <div>
                          <dt className="text-muted-foreground">Package</dt>
                          <dd className="mt-0.5 font-semibold text-forest">{offer.name}</dd>
                        </div>
                      </div>
                      {(values.specialRequirements ?? "").trim() && (
                        <div className="sm:col-span-2">
                          <dt className="text-muted-foreground">Special requirements</dt>
                          <dd className="mt-0.5 wrap-anywhere whitespace-pre-line text-forest">
                            {values.specialRequirements ?? ""}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <p className="rounded-xl bg-secondary/70 p-4 text-sm leading-relaxed text-muted-foreground">
                      On submit we save revision {offer.version} of this package and its full menu.
                      The manager confirms availability at these terms. Payment opens only after
                      service is delivered.
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {submitError && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
              >
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p>{submitError}</p>
                  {staleTerms && (
                    <Button
                      variant="link"
                      className="mt-1 h-auto px-0"
                      onClick={() => {
                        setStep(0);
                        setStaleTerms(false);
                      }}
                    >
                      Review updated terms
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
              <Button
                type="button"
                variant="ghost"
                disabled={step === 0 || isSubmitting}
                onClick={() => setStep((current) => Math.max(0, current - 1))}
              >
                <ArrowLeft aria-hidden="true" /> Back
              </Button>
              {step < 2 ? (
                <Button
                  key="continue"
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    void advance();
                  }}
                >
                  Continue <ArrowRight aria-hidden="true" />
                </Button>
              ) : (
                <Button key="submit" type="submit" loading={isSubmitting}>
                  {isSubmitting ? "Sending request…" : "Send booking request"}
                  {!isSubmitting && <ReceiptText aria-hidden="true" />}
                </Button>
              )}
            </div>
          </form>
        </div>
        <aside aria-label="Booking summary" className="lg:sticky lg:top-28">
          <Estimate offer={offer} guests={guests} />
        </aside>
      </div>
    </>
  );
}

export function BookingFlow({ packageId }: { packageId: string }) {
  const query = useQuery(detailQuery(packageId));
  if (query.isPending) {
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-busy="true">
        <div className="h-96 animate-pulse rounded-2xl border bg-card" />
        <div className="h-72 animate-pulse rounded-2xl border bg-card" />
      </div>
    );
  }
  if (query.isError)
    return (
      <Retry
        message="We couldn’t load this menu."
        retry={query.refetch}
        pending={query.isFetching}
      />
    );
  if (!query.data)
    return (
      <EmptyState
        icon={Utensils}
        title="This package isn’t available"
        description="It may have been paused or removed. Explore the other menus on FeastWeave."
      >
        <Button asChild>
          <Link href="/packages">Browse all packages</Link>
        </Button>
      </EmptyState>
    );
  return <Flow key={query.data.id} offer={query.data} onRefresh={query.refetch} />;
}
