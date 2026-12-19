import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-[color,background-color,border-color,box-shadow,scale] duration-150 ease-out disabled:pointer-events-none disabled:opacity-55 aria-busy:opacity-85 motion-safe:active:scale-[0.97] [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-forest-deep hover:shadow-sm",
        secondary: "bg-champagne text-champagne-foreground hover:bg-champagne/80",
        outline: "border border-primary/70 bg-card text-primary hover:bg-accent",
        ghost: "text-primary hover:bg-accent",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        link: "text-primary underline underline-offset-4 hover:decoration-2",
      },
      size: {
        default: "px-5 py-2.5",
        sm: "px-3 py-2 text-[13px]",
        lg: "min-h-12 px-6 py-3 text-base",
        icon: "size-11 rounded-full",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> &
  ({ asChild: true; loading?: never; disabled?: never } | { asChild?: false; loading?: boolean });

function Button({
  asChild = false,
  loading,
  disabled,
  className,
  variant,
  size,
  children,
  type,
  ...props
}: ButtonProps) {
  const styles = cn(buttonVariants({ variant, size }), className);
  if (asChild)
    return (
      <Slot data-slot="button" className={styles} {...props}>
        {children}
      </Slot>
    );
  return (
    <button
      data-slot="button"
      type={type ?? "button"}
      className={styles}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export { Button, buttonVariants, type ButtonProps };
