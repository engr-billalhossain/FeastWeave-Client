"use client";

import { useSyncExternalStore } from "react";
import { motion, type HTMLMotionProps, type Variants } from "motion/react";

const preference = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  if (!window.matchMedia) return () => {};
  const media = window.matchMedia(preference);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// Follow changes to the system preference without a page reload.
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(preference).matches ?? true,
    () => true,
  );
}

const ease = { duration: 0.2, ease: "easeOut" } as const;
const reveal: Variants = {
  visible: { opacity: [0.5, 1], y: [8, 0], transition: ease },
};

type FrameProps = HTMLMotionProps<"div">;

// The resting HTML is visible before hydration and without JavaScript.
export function Reveal(props: FrameProps) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      initial={false}
      variants={reveal}
      whileInView={reduced ? undefined : "visible"}
      viewport={{ once: true }}
      {...props}
    />
  );
}

export function Stagger({ interval = 0.045, ...props }: FrameProps & { interval?: number }) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      initial={false}
      whileInView={reduced ? undefined : "visible"}
      viewport={{ once: true }}
      variants={{ visible: { transition: { staggerChildren: interval } } }}
      {...props}
    />
  );
}

export function StaggerItem(props: FrameProps) {
  return <motion.div variants={reveal} {...props} />;
}

export function HoverLift(props: FrameProps) {
  const reduced = usePrefersReducedMotion();
  return <motion.div whileHover={reduced ? undefined : { y: -3 }} transition={ease} {...props} />;
}

export function Pressable({ type = "button", ...props }: HTMLMotionProps<"button">) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.button
      type={type}
      whileTap={reduced || props.disabled ? undefined : { scale: 0.97 }}
      transition={{ ...ease, duration: 0.15 }}
      {...props}
    />
  );
}
