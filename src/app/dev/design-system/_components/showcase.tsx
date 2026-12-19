"use client";

import Image from "next/image";
import { CodeXml } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Wordmark } from "@/components/public/wordmark";
import { cn } from "@/lib/utils";
import figs from "../_assets/figs.webp";
import { Gallery } from "./gallery";
import { Foundations, MotionGallery } from "./principles";

const sections = {
  components: {
    name: "Components",
    title: "Component",
    emphasis: "library",
    summary: "Try each component and copy its React code.",
    Content: Gallery,
  },
  foundations: {
    name: "Foundations",
    title: "Design",
    emphasis: "foundations",
    summary: "The colors, type and spacing behind FeastWeave.",
    Content: Foundations,
  },
  motion: {
    name: "Motion",
    title: "Motion",
    emphasis: "studies",
    summary: "Preview hover, press and entrance animations.",
    Content: MotionGallery,
  },
};

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function currentPage() {
  if (location.hash === "#motion") return "motion";
  if (location.hash === "#foundations") return "foundations";
  return "components";
}

const frame = "mx-auto w-full max-w-[1280px] px-4 sm:px-8 lg:px-12";

export function Showcase() {
  const page = useSyncExternalStore(subscribe, currentPage, () => "components" as const);
  const { title, emphasis, summary, Content } = sections[page];

  return (
    <div className="min-h-dvh">
      <header className="bg-primary text-ivory">
        <div
          className={cn(
            frame,
            "grid grid-cols-[1fr_auto] items-center pt-3 md:grid-cols-[1fr_auto_1fr] md:pt-0",
          )}
        >
          <div className="justify-self-start">
            <Wordmark inverse href="#components" className="text-[22px] sm:text-[27px]" />
          </div>
          <nav
            className="col-span-2 row-start-2 flex justify-between gap-3 sm:justify-center sm:gap-10 md:col-span-1 md:col-start-2 md:row-start-1"
            aria-label="Design system"
          >
            {Object.entries(sections).map(([key, { name }]) => (
              <a
                key={key}
                href={"#" + key}
                aria-current={key === page ? "page" : undefined}
                className="flex min-h-13 items-center border-b-2 border-transparent text-[13px] font-medium text-ivory/80 transition-colors hover:text-ivory aria-[current=page]:border-champagne aria-[current=page]:text-champagne sm:text-sm md:min-h-[76px]"
              >
                {name}
              </a>
            ))}
          </nav>
          <span className="inline-flex items-center gap-2 justify-self-end rounded-full border border-champagne/35 px-3 py-1.5 text-xs font-medium text-champagne sm:px-3.5">
            <CodeXml className="size-4" aria-hidden="true" />
            Dev only
          </span>
        </div>
      </header>
      <main>
        <div className="isolate border-t border-ivory/15 bg-primary text-ivory">
          <div
            className={cn(
              frame,
              "relative flex items-center justify-between gap-4 py-9 sm:py-11 lg:py-12",
            )}
          >
            <div className="relative z-10 md:w-[58%]">
              <p className="flex items-center gap-3 eyebrow text-[11px] text-champagne">
                <span aria-hidden="true" className="h-px w-8 bg-champagne/90" /> Design system
              </p>
              <h1 className="mt-3.5 editorial text-[clamp(2rem,9vw,3.6rem)] text-ivory md:text-[clamp(2.8rem,5.2vw,4.65rem)]">
                {title} <em className="ml-[0.04em] font-normal text-champagne">{emphasis}</em>
              </h1>
              <p className="mt-4 max-w-[38rem] text-sm leading-relaxed text-balance text-ivory/80 sm:text-base">
                {summary}
              </p>
            </div>
            <Image
              alt=""
              aria-hidden="true"
              src={figs}
              loading="eager"
              sizes="(max-width: 767px) 0px, (max-width: 1280px) 38vw, 478px"
              className="absolute right-8 hidden h-auto w-[36%] opacity-90 mix-blend-screen md:block lg:right-12 lg:w-[38%]"
            />
          </div>
        </div>
        <div className={cn(frame, "pt-7 pb-16 sm:pt-9")}>
          <Content />
        </div>
      </main>
    </div>
  );
}
