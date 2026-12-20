"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Bot,
  Check,
  ChefHat,
  LoaderCircle,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { PackagePhoto } from "@/components/catalogue/package-card";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/catalogue";
import { priceMinor } from "@/lib/package-search";
import { z } from "zod";

const cardSchema = z
  .object({
    id: z.string().regex(/^[a-f\d]{24}$/i),
    name: z.string().min(1).max(160),
    category: z.string().min(1).max(160),
    summary: z.string().min(1).max(3000),
    cover: z.url({ protocol: /^https$/ }).nullable(),
    minGuests: z.int().positive(),
    guestCount: z.int().positive(),
    unitPriceMinor: z.int().positive(),
    totalMinor: z.int().positive(),
    currency: z.literal("BDT"),
    menu: z.array(
      z.object({
        name: z.string().min(1).max(160),
        foodCategory: z.string().min(1).max(80),
      }),
    ),
    preferenceMatchCount: z.int().nonnegative(),
    preferenceTermCount: z.int().nonnegative(),
  })
  .refine(
    ({ totalMinor, unitPriceMinor, guestCount }) =>
      Number.isSafeInteger(unitPriceMinor * guestCount) &&
      totalMinor === unitPriceMinor * guestCount,
  );
const assistantResponse = z.object({
  data: z.object({
    type: z.enum(["answer", "clarification", "noMatches"]),
    message: z.string().min(1).max(1200),
    packages: z.array(cardSchema).max(3),
  }),
});

type Request = {
  message: string;
  eventType?: string;
  guestCount?: number;
  budgetMinor?: number;
  preferences?: string;
};
type AssistantCard = z.infer<typeof cardSchema>;
type ChatMessage = {
  id: number;
  role: "assistant" | "user";
  text: string;
  packages?: AssistantCard[];
  retry?: Request;
};

const api = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1").replace(/\/+$/, "");

function packageLink(id: string) {
  return "/packages/" + id;
}

function PackageSuggestion({ offer }: { offer: AssistantCard }) {
  return (
    <Link
      href={packageLink(offer.id)}
      className="group block overflow-hidden rounded-xl border border-forest/15 bg-white text-foreground transition hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <article>
        <div className="relative h-28 overflow-hidden bg-secondary">
          <PackagePhoto
            src={offer.cover}
            name={offer.name}
            sizes="(max-width: 640px) 90vw, 400px"
          />
          <span className="absolute top-2 left-2 rounded-full bg-ivory/95 px-2.5 py-1 text-[11px] font-semibold text-forest">
            {offer.category}
          </span>
        </div>
        <div className="grid gap-2 p-3">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-heading text-sm leading-snug font-bold text-primary">
              {offer.name}
            </h4>
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 shrink-0 text-gold transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {offer.menu.map(({ name }) => name).join(" · ")}
          </p>
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1 border-t border-forest/10 pt-2">
            <p className="text-xs text-muted-foreground">
              {formatPrice(offer.unitPriceMinor)} / guest
            </p>
            <p className="text-right text-xs font-semibold text-primary">
              Est. {formatPrice(offer.totalMinor)}
              <span className="block font-normal text-muted-foreground">
                for {offer.guestCount} guests
              </span>
            </p>
          </div>
          {offer.preferenceTermCount > 0 && (
            <p className="flex items-center gap-1 text-[11px] text-success">
              <Check aria-hidden="true" className="size-3.5" />
              Matches {offer.preferenceMatchCount} of {offer.preferenceTermCount} menu terms
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}

function Message({
  message,
  onRetry,
  onPrompt,
}: {
  message: ChatMessage;
  onRetry: (request: Request) => void;
  onPrompt: (eventType: string, text: string, preferences?: string) => void;
}) {
  const assistant = message.role === "assistant";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={assistant ? "flex justify-start" : "flex justify-end"}
    >
      <div
        className={
          assistant
            ? "max-w-[94%] rounded-2xl rounded-tl-sm bg-secondary/60 px-3.5 py-3 text-sm leading-relaxed"
            : "max-w-[88%] rounded-2xl rounded-tr-sm bg-forest px-3.5 py-3 text-sm leading-relaxed text-white"
        }
      >
        {assistant && (
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-forest">
            <Bot aria-hidden="true" className="size-3.5" />
            FeastWeave Assistant
          </p>
        )}
        <p className="whitespace-pre-wrap">{message.text}</p>
        {assistant && message.packages && message.packages.length > 0 && (
          <div className="mt-3 grid gap-2.5">
            {message.packages.map((offer) => (
              <PackageSuggestion key={offer.id} offer={offer} />
            ))}
          </div>
        )}
        {assistant && message.retry && (
          <Button
            variant="outline"
            size="sm"
            className="mt-3 min-h-10 rounded-full bg-white"
            onClick={() => message.retry && onRetry(message.retry)}
          >
            <LoaderCircle aria-hidden="true" className="size-4" />
            Retry recommendation
          </Button>
        )}
        {assistant && message.id === 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                ["Wedding", "Help me plan a wedding menu"],
                ["Corporate", "Find a menu for a corporate event"],
                ["Birthday", "Show ideas for a birthday celebration"],
              ] as const
            ).map(([event, prompt]) => (
              <button
                key={event}
                type="button"
                onClick={() => onPrompt(event, prompt)}
                className="min-h-10 rounded-full border border-forest/20 bg-white px-3 text-xs font-semibold text-forest transition hover:border-gold hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {event} menu
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

const greeting: ChatMessage = {
  id: 0,
  role: "assistant",
  text: "Welcome! Tell me your event type, guest count, total budget, and food preferences. I’ll compare real packages and their published menus. A manager must confirm availability for your date.",
};

export function CateringAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([greeting]);
  const [composer, setComposer] = useState("");
  const [eventType, setEventType] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [budget, setBudget] = useState("");
  const [preferences, setPreferences] = useState("");
  const [typing, setTyping] = useState(false);
  const [formError, setFormError] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(1);

  useEffect(() => {
    if (!open) return;
    composerRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        window.requestAnimationFrame(() => toggleRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, typing]);

  function currentRequest(message: string): Request | null {
    const parsedBudget = priceMinor(budget);
    if (parsedBudget === null) {
      setFormError("Enter a valid budget amount, such as 25000 or 25000.50.");
      return null;
    }
    const guests = guestCount.trim() ? Number(guestCount) : undefined;
    if (guests !== undefined && (!Number.isSafeInteger(guests) || guests < 1 || guests > 100_000)) {
      setFormError("Guest count must be a whole number between 1 and 100,000.");
      return null;
    }
    if (parsedBudget !== undefined && parsedBudget < 1) {
      setFormError("Total budget must be greater than zero.");
      return null;
    }
    setFormError("");
    return {
      message,
      ...(eventType.trim() && { eventType: eventType.trim() }),
      ...(guests !== undefined && { guestCount: guests }),
      ...(parsedBudget !== undefined && { budgetMinor: parsedBudget }),
      ...(preferences.trim() && { preferences: preferences.trim() }),
    };
  }

  async function sendRequest(request: Request, appendUser = true) {
    if (typing) return;
    const assistantId = idRef.current++;
    if (appendUser) {
      setMessages((items) => [
        ...items,
        { id: idRef.current++, role: "user", text: request.message },
      ]);
    }
    setTyping(true);
    try {
      const response = await fetch(api + "/assistant/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify(request),
      });
      if (!response.ok) {
        const err = new Error(
          response.status === 429
            ? "The assistant is receiving a lot of requests. Please retry in a moment."
            : "I couldn’t reach the assistant. Please check your connection and retry.",
        );
        throw err;
      }
      const result = assistantResponse.parse(await response.json()).data;
      setMessages((items) => [
        ...items,
        { id: assistantId, role: "assistant", text: result.message, packages: result.packages },
      ]);
    } catch (error) {
      const text =
        error instanceof z.ZodError
          ? "I received an unexpected response. Please retry."
          : error instanceof Error && error.name === "TimeoutError"
            ? "That took too long. Please retry."
            : error instanceof Error
              ? error.message
              : "I couldn’t complete that request. Please retry.";
      setMessages((items) => [
        ...items,
        { id: assistantId, role: "assistant", text, retry: request },
      ]);
    } finally {
      setTyping(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = composer.trim();
    if (!text || typing) return;
    const request = currentRequest(text);
    if (!request) return;
    setComposer("");
    void sendRequest(request);
  }

  function choosePrompt(type: string, prompt: string, preference?: string) {
    setEventType(type);
    if (preference) setPreferences(preference);
    setComposer(prompt);
    composerRef.current?.focus();
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            key="catering-assistant"
            id="assistant-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="assistant-title"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-2 top-2 z-50 flex h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-3xl border border-forest/15 bg-ivory shadow-[0_24px_80px_rgba(16,55,46,0.24)] sm:inset-auto sm:top-auto sm:right-5 sm:bottom-20 sm:h-[min(48rem,calc(100dvh-7rem))] sm:w-[min(30rem,calc(100vw-2.5rem))]"
          >
            <header className="flex items-center gap-3 border-b border-forest/10 bg-white px-4 py-3.5">
              <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-forest text-champagne">
                <ChefHat aria-hidden="true" className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="assistant-title"
                  className="font-heading text-base font-extrabold text-primary"
                >
                  FeastWeave Assistant
                </h2>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Sparkles aria-hidden="true" className="size-3 text-gold" />
                  Real menus · clear estimates
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close catering assistant"
                onClick={() => {
                  setOpen(false);
                  window.requestAnimationFrame(() => toggleRef.current?.focus());
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </header>

            <div className="grid grid-cols-2 gap-2 border-b border-forest/10 bg-white/70 p-3 sm:grid-cols-3">
              <label className="col-span-2 grid gap-1 text-[11px] font-semibold text-muted-foreground sm:col-span-1">
                Event type
                <input
                  aria-label="Event type"
                  value={eventType}
                  onChange={(event) => setEventType(event.target.value)}
                  maxLength={80}
                  placeholder="Wedding"
                  className="h-10 min-w-0 rounded-lg border border-input bg-white px-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">
                Guest count
                <input
                  aria-label="Guest count"
                  type="number"
                  min={1}
                  max={100000}
                  value={guestCount}
                  onChange={(event) => setGuestCount(event.target.value)}
                  placeholder="120"
                  className="h-10 min-w-0 rounded-lg border border-input bg-white px-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-muted-foreground">
                Total budget (BDT)
                <input
                  aria-label="Total budget in BDT"
                  inputMode="decimal"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  maxLength={18}
                  placeholder="25000"
                  className="h-10 min-w-0 rounded-lg border border-input bg-white px-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
              </label>
              <label className="col-span-2 grid gap-1 text-[11px] font-semibold text-muted-foreground sm:col-span-3">
                Food preferences
                <input
                  aria-label="Food preferences"
                  value={preferences}
                  onChange={(event) => setPreferences(event.target.value)}
                  maxLength={240}
                  placeholder="e.g. vegetarian, chicken, mild spice"
                  className="h-10 min-w-0 rounded-lg border border-input bg-white px-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
              </label>
              {formError && (
                <p
                  role="alert"
                  className="col-span-2 text-xs font-medium text-destructive sm:col-span-3"
                >
                  {formError}
                </p>
              )}
            </div>

            <div
              ref={logRef}
              role="log"
              aria-label="Assistant conversation"
              aria-live="polite"
              aria-relevant="additions text"
              className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4"
            >
              {messages.map((message) => (
                <Message
                  key={message.id}
                  message={message}
                  onRetry={(request) => void sendRequest(request, false)}
                  onPrompt={choosePrompt}
                />
              ))}
              {typing && (
                <div role="status" aria-label="Assistant is thinking" className="flex">
                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-secondary/60 px-3.5 py-3 text-sm text-muted-foreground">
                    <span className="sr-only">Assistant is thinking</span>
                    <span aria-hidden="true" className="flex gap-1">
                      {[0, 1, 2].map((dot) => (
                        <motion.span
                          key={dot}
                          animate={{ y: [0, -4, 0] }}
                          transition={{ duration: 0.7, repeat: Infinity, delay: dot * 0.12 }}
                          className="size-1.5 rounded-full bg-forest/70"
                        />
                      ))}
                    </span>
                    Checking published packages…
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={submit} className="border-t border-forest/10 bg-white p-3">
              <label htmlFor="assistant-message" className="sr-only">
                Message the catering assistant
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  id="assistant-message"
                  ref={composerRef}
                  rows={2}
                  value={composer}
                  onChange={(event) => setComposer(event.target.value)}
                  maxLength={700}
                  placeholder="What are you planning?"
                  className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-input bg-ivory px-3 py-2.5 text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
                <Button
                  type="submit"
                  aria-label="Send message"
                  disabled={!composer.trim() || typing}
                  className="size-11 min-h-11 rounded-xl px-0"
                >
                  <Send aria-hidden="true" className="size-4" />
                </Button>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                Don’t include contact, payment, or medical details. Published menu wording is not
                allergen verification. Event availability requires manager confirmation.
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        ref={toggleRef}
        aria-label={
          open ? "Close FeastWeave catering assistant" : "Open FeastWeave catering assistant"
        }
        aria-expanded={open}
        aria-controls="assistant-panel"
        onClick={() => setOpen((value) => !value)}
        className={`fixed right-4 bottom-4 z-50 grid size-14 place-items-center rounded-full bg-forest px-0 text-champagne shadow-[0_10px_30px_rgba(16,55,46,0.3)] transition hover:bg-forest-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:right-5 sm:bottom-5 ${open ? "invisible" : ""}`}
      >
        {open ? (
          <X aria-hidden="true" className="size-5" />
        ) : (
          <>
            <MessageCircle aria-hidden="true" className="size-5" />
            <span className="sr-only">Chat with our event catering assistant</span>
          </>
        )}
      </button>
    </>
  );
}
