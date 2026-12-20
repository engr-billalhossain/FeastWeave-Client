"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, type Variants } from "motion/react";
import feast from "@/assets/home/feast.webp";
import banquet from "@/assets/home/banquet.webp";
import reception from "@/assets/home/reception.webp";
import { Button } from "@/components/ui/button";
import { Stagger, StaggerItem, usePrefersReducedMotion } from "@/components/ui/motion";
import { Kicker } from "./kicker";
import styles from "./hero.module.css";

const scenes = [
  { image: feast, alt: "A brass tray of golden rice, flatbread and curry with fresh coriander" },
  { image: reception, alt: "Candlelit reception tables with a buffet of fresh canapés" },
  { image: banquet, alt: "An Indonesian feast of grilled chicken, fresh vegetables and fritters" },
];

const entrance: Variants = {
  visible: {
    opacity: [0.35, 1],
    y: [18, 0],
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

export function Hero() {
  const [index, setIndex] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;

    const interval = window.setInterval(() => {
      setIndex((current) => (current + 1) % scenes.length);
    }, 2000);

    return () => window.clearInterval(interval);
  }, [reduced]);

  return (
    <section aria-labelledby="home-title" className={styles.hero}>
      <div className={styles.scene}>
        {scenes.map(({ image, alt }, i) => (
          <motion.div
            key={alt}
            aria-hidden={i !== index}
            initial={false}
            animate={{
              opacity: i === index ? 1 : 0,
              scale: reduced ? 1 : i === index ? [1.055, 1] : 1,
            }}
            transition={{
              duration: reduced ? 0 : 0.6,
              scale: { duration: reduced ? 0 : 1.25, ease: "easeOut" },
            }}
            className="absolute inset-0"
          >
            <Image
              src={image}
              alt={alt}
              fill
              sizes="(min-width: 768px) 79vw, 100vw"
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              className="object-cover"
              style={{ objectPosition: i === 0 ? "50% 47%" : "63% 50%" }}
            />
          </motion.div>
        ))}
      </div>

      <div className="relative public-container flex flex-1 flex-col">
        <Stagger className={styles.copy} interval={0.095}>
          <StaggerItem variants={entrance}>
            <Kicker>Curated event catering</Kicker>
          </StaggerItem>
          <StaggerItem variants={entrance}>
            <h1 id="home-title" className={styles.title}>
              Great Food.
              <br />
              Seamless <em className="font-normal text-[#347a5d]">Events.</em>
            </h1>
          </StaggerItem>
          <StaggerItem variants={entrance}>
            <p className="mt-6 max-w-[31rem] text-base leading-relaxed text-pretty text-foreground/80 lg:text-lg">
              From family dinners to wedding feasts, compare local caterers, menus and prices per
              guest.
            </p>
          </StaggerItem>
          <StaggerItem className="mt-8 flex flex-wrap gap-3 sm:gap-4" variants={entrance}>
            <Button
              asChild
              variant="secondary"
              className="min-h-13 gap-3 rounded-xl px-6 hover:bg-ivory"
            >
              <Link href="/packages">
                Explore Catering Services <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="min-h-13 gap-3 rounded-xl border-forest/25 bg-white/70 px-6 text-forest hover:bg-white"
            >
              <Link href="/contact#partners">
                Become a Partner <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </StaggerItem>
        </Stagger>

        <div className="mt-auto flex items-center justify-between gap-4 pb-6 sm:pb-8">

          <div role="group" aria-label="Catering photography" className="flex items-center gap-2.5">

            <span className="sr-only" aria-live="polite" aria-atomic="true">
              Photo {index + 1} of {scenes.length}. {scenes[index]!.alt}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
