import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs leading-5 font-semibold [&_svg]:size-3.5",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        champagne: "bg-champagne text-champagne-foreground",
        neutral: "bg-foreground/[0.06] text-muted-foreground",
        success: "bg-success-surface text-success",
        waiting: "bg-waiting-surface text-waiting",
        progress: "bg-progress-surface text-progress",
        destructive: "bg-danger-surface text-destructive",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  variant,
  className,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
