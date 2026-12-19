import type { ComponentProps } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Wordmark({
  inverse = false,
  href = "/",
  className,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "children"> & {
  inverse?: boolean;
  href?: string;
}) {
  return (
    <Link
      {...props}
      href={href}
      className={cn(
        "inline-flex min-h-11 w-fit items-center gap-2 rounded-md font-display text-[23px] leading-none font-semibold tracking-[-0.04em] sm:gap-2.5 sm:text-[29px]",
        inverse ? "text-ivory" : "text-forest",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className={cn("h-9 w-10 shrink-0 sm:h-11 sm:w-12", inverse && "text-champagne")}
        viewBox="0 0 48 44"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 33h38M7 33a17 17 0 1 1 34 0M3 37h42l-4 3H7zM13 28a12 12 0 0 1 7-7" />
        <path
          className={inverse ? undefined : "text-gold"}
          d="M24 16v-4C23 6 18 4 13 5c1 5 5 8 11 7Zm0 1c0-8 4-14 13-14-1 6-6 10-13 10"
        />
      </svg>
      FeastWeave
    </Link>
  );
}
