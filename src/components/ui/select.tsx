"use client";

import type { ComponentProps } from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { controlStyles } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SelectProps = Omit<ComponentProps<typeof SelectPrimitive.Root>, "children"> &
  Pick<
    ComponentProps<typeof SelectPrimitive.Trigger>,
    "id" | "className" | "ref" | "aria-label" | "aria-describedby" | "aria-invalid" | "onBlur"
  > & {
    placeholder: string;
    options: readonly { value: string; label: string; disabled?: boolean }[];
  };

export function Select({
  id,
  className,
  ref,
  placeholder,
  options,
  "aria-label": label,
  "aria-invalid": invalid,
  "aria-describedby": description,
  onBlur,
  ...props
}: SelectProps) {
  return (
    <SelectPrimitive.Root {...props}>
      <SelectPrimitive.Trigger
        ref={ref}
        data-slot="select"
        id={id}
        aria-label={label}
        aria-describedby={description}
        aria-invalid={invalid}
        onBlur={onBlur}
        className={cn(
          controlStyles,
          "flex items-center justify-between gap-3 text-left data-placeholder:text-muted-foreground",
          className,
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-primary" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[60] max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width) overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg motion-safe:animate-in motion-safe:duration-150 motion-safe:fade-in"
        >
          <SelectPrimitive.ScrollUpButton className="flex justify-center">
            <ChevronUp aria-hidden="true" className="size-4" />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="p-1">
            {options.map(({ value, label, disabled }) => (
              <SelectPrimitive.Item
                key={value}
                value={value}
                disabled={disabled}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm outline-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-accent data-highlighted:text-accent-foreground data-highlighted:ring-2 data-highlighted:ring-primary data-highlighted:ring-inset"
              >
                <SelectPrimitive.ItemText>{label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check aria-hidden="true" className="size-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="flex justify-center">
            <ChevronDown aria-hidden="true" className="size-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
