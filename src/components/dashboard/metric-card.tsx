"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { animate } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { usePrefersReducedMotion } from "@/components/ui/motion";
import { formatMinor } from "@/lib/analytics";
import { cn } from "@/lib/utils";

function display(value: number | string) {
  return typeof value === "string" ? formatMinor(value) : value.toLocaleString("en-BD");
}

export function Counter({ value }: { value: number | string }) {
  const reduced = usePrefersReducedMotion();
  const output = useRef<HTMLSpanElement>(null);
  const final = display(value);
  useEffect(() => {
    const node = output.current;
    if (!node || reduced || BigInt(value) === 0n) return;
    const animation = animate(0, 1000, {
      duration: 0.55,
      ease: "easeOut",
      onUpdate(progress) {
        const current = (BigInt(value) * BigInt(Math.round(progress))) / 1000n;
        node.textContent = display(
          typeof value === "string" ? current.toString() : Number(current),
        );
      },
    });
    return () => {
      animation.stop();
      node.textContent = final;
    };
  }, [value, final, reduced]);
  return (
    <>
      <span className="sr-only">{final}</span>
      <span ref={output} aria-hidden="true">
        {final}
      </span>
    </>
  );
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  note,
  featured = false,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  note: ReactNode;
  featured?: boolean;
}) {
  return (
    <article
      aria-label={label}
      className={cn(
        "min-w-0 rounded-2xl border border-[#e2e8e1] bg-white p-4 text-primary shadow-card sm:p-5",
        featured && "border-forest bg-forest text-white",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{label}</h2>
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl bg-secondary",
            featured && "bg-white/10 text-champagne",
          )}
        >
          <Icon aria-hidden="true" className="size-[18px]" />
        </span>
      </div>
      <p className="mt-3 font-heading text-2xl font-bold tracking-tight wrap-anywhere tabular-nums sm:text-[1.7rem]">
        <Counter value={value} />
      </p>
      <p
        className={cn(
          "mt-1 text-[13px] text-muted-foreground tabular-nums",
          featured && "text-white/85",
        )}
      >
        {note}
      </p>
    </article>
  );
}
