"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Images, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePrefersReducedMotion } from "@/components/ui/motion";
import type { PackageDetails } from "@/lib/catalogue";
import { cn } from "@/lib/utils";
import { PackagePhoto } from "./package-card";

type Slide = { src: string; alt: string; caption?: string };

const secureUrl = (value: string | null | undefined): value is string =>
  typeof value === "string" && /^https:\/\//i.test(value);

// The cover leads, followed by the rest of the package photos and any dish
// images. Duplicates are dropped so one photo is never shown twice.
function gallerySlides(offer: PackageDetails): Slide[] {
  const slides: Slide[] = [];
  const seen = new Set<string>();
  const add = (src: string | null | undefined, alt: string, caption?: string) => {
    if (!secureUrl(src) || seen.has(src)) return;
    seen.add(src);
    slides.push({ src, alt, caption });
  };
  add(offer.cover, offer.name, "Package cover");
  for (const image of offer.images ?? []) add(image, offer.name);
  for (const item of offer.menu) add(item.image, item.name, item.name);
  return slides;
}

function SlideFrame({
  slide,
  sizes,
  className,
  reduced,
}: {
  slide: Slide;
  sizes: string;
  className?: string;
  reduced: boolean;
}) {
  return (
    <motion.div
      key={slide.src}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.28, ease: "easeOut" }}
      className="absolute inset-0"
    >
      <PackagePhoto src={slide.src} name={slide.alt} sizes={sizes} className={className} eager />
    </motion.div>
  );
}

function Thumbnails({
  slides,
  active,
  onSelect,
}: {
  slides: Slide[];
  active: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div role="group" aria-label="Package photos" className="flex gap-2 overflow-x-auto pb-1">
      {slides.map((slide, index) => (
        <button
          key={slide.src}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={`Photo ${index + 1} of ${slides.length}${slide.caption ? `: ${slide.caption}` : ""}`}
          aria-current={index === active ? "true" : undefined}
          className={cn(
            "relative block size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-secondary transition-colors sm:size-20",
            index === active ? "border-primary" : "border-transparent hover:border-primary/50",
          )}
        >
          <PackagePhoto
            src={slide.src}
            name={slide.alt}
            sizes="80px"
            className="object-cover transition-none"
          />
        </button>
      ))}
    </div>
  );
}

export function PackageGallery({ offer }: { offer: PackageDetails }) {
  const slides = useMemo(() => gallerySlides(offer), [offer]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const reduced = usePrefersReducedMotion();

  function show(next: number) {
    if (slides.length < 2) return;
    setActive(((next % slides.length) + slides.length) % slides.length);
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(active - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      show(active + 1);
    }
  }

  if (!slides.length)
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-secondary sm:aspect-[3/2]">
        <PackagePhoto src={null} name={offer.name} sizes="(min-width: 1024px) 48vw, 100vw" eager />
      </div>
    );

  const current = slides[active]!;
  const count = slides.length;

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open photo gallery for ${offer.name}, ${count} ${count === 1 ? "photo" : "photos"}`}
        className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border bg-secondary sm:aspect-[3/2]"
      >
        <AnimatePresence initial={false}>
          <SlideFrame
            key={current.src}
            slide={current}
            sizes="(min-width: 1024px) 48vw, 100vw"
            className="object-cover"
            reduced={reduced}
          />
        </AnimatePresence>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-linear-to-t from-forest-deep/70 to-transparent p-4 text-ivory">
          <span className="inline-flex items-center gap-2 rounded-full bg-forest-deep/55 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
            <Images className="size-4" aria-hidden="true" />
            Photo {active + 1} of {count}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory/95 px-3 py-1.5 text-xs font-semibold text-forest">
            <Maximize2 className="size-3.5" aria-hidden="true" />
            View all
          </span>
        </span>
      </button>

      {count > 1 && (
        <div className="mt-3">
          <Thumbnails
            slides={slides}
            active={active}
            onSelect={(index) => {
              setActive(index);
              setOpen(true);
            }}
          />
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-5xl gap-4 p-4 sm:p-6" onKeyDown={handleKey}>
          <DialogTitle className="sr-only">{offer.name} photo gallery</DialogTitle>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-forest-deep/5 sm:aspect-[16/10]">
            <AnimatePresence initial={false}>
              <SlideFrame
                key={current.src}
                slide={current}
                sizes="(min-width: 64rem) 80vw, 100vw"
                className="object-contain"
                reduced={reduced}
              />
            </AnimatePresence>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <DialogDescription aria-live="polite">
              <span className="font-semibold text-foreground tabular-nums">
                {active + 1} of {count}
              </span>
              {current.caption && <span className="ml-2">· {current.caption}</span>}
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Previous photo"
                onClick={() => show(active - 1)}
                disabled={count < 2}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Next photo"
                onClick={() => show(active + 1)}
                disabled={count < 2}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
          {count > 1 && <Thumbnails slides={slides} active={active} onSelect={setActive} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
