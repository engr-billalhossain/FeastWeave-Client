import type { ComponentProps } from "react";
import { Minus, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NumberStepperProps = Omit<
  ComponentProps<typeof Input>,
  "value" | "onChange" | "type" | "min" | "max" | "step" | "defaultValue"
> & {
  min: number;
  max: number;
  value: string;
  onValueChange: (value: string) => void;
  decrementLabel?: string;
  incrementLabel?: string;
};

export function NumberStepper({
  min,
  max,
  value,
  onValueChange,
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  className,
  disabled,
  readOnly,
  ...props
}: NumberStepperProps) {
  function step(amount: number) {
    const next = value === "" ? min : Math.trunc(Number(value)) + amount;
    onValueChange(String(Math.min(max, Math.max(min, next))));
  }

  return (
    <div data-slot="number-stepper" className="relative flex items-center">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="absolute left-0 rounded-lg"
        disabled={disabled || readOnly || Number(value) <= min}
        aria-label={decrementLabel}
        onClick={() => step(-1)}
      >
        <Minus aria-hidden="true" />
      </Button>
      <Input
        type="number"
        min={min}
        max={max}
        step={1}
        disabled={disabled}
        readOnly={readOnly}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className={cn(
          "h-11 [appearance:textfield] px-12 text-center font-medium tabular-nums [&::-webkit-inner-spin-button]:appearance-none",
          className,
        )}
        {...props}
      />
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="absolute right-0 rounded-lg"
        disabled={disabled || readOnly || Number(value) >= max}
        aria-label={incrementLabel}
        onClick={() => step(1)}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}
