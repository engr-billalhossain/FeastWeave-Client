import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Table({ className, label, ...props }: ComponentProps<"table"> & { label: string }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative w-full max-w-full overflow-x-auto overscroll-x-contain rounded-lg"
    >
      <table
        data-slot="table"
        aria-label={label}
        className={cn("w-full text-left text-sm tabular-nums", className)}
        {...props}
      />
    </div>
  );
}
export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return <thead className={cn("bg-secondary/70 text-primary", className)} {...props} />;
}
export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return (
    <tbody
      className={cn("divide-y [&_tr]:transition-colors [&_tr:hover]:bg-ivory/60", className)}
      {...props}
    />
  );
}
export function TableRow(props: ComponentProps<"tr">) {
  return <tr {...props} />;
}
export function TableHead({ className, scope = "col", ...props }: ComponentProps<"th">) {
  return (
    <th
      scope={scope}
      className={cn("px-4 py-3 text-[13px] font-semibold whitespace-nowrap", className)}
      {...props}
    />
  );
}
export function TableCell({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn("px-4 py-3.5 align-middle", className)} {...props} />;
}
export function TableCaption({ className, ...props }: ComponentProps<"caption">) {
  return (
    <caption
      className={cn("caption-bottom pt-3 text-left text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}
