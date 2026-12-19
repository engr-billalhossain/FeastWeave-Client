import { cloneElement, useId, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}

type Control = Pick<
  ComponentProps<"input">,
  "id" | "required" | "aria-describedby" | "aria-invalid"
>;
type FieldProps = {
  label: ReactNode;
  description?: ReactNode;
  error?: string;
  className?: string;
  children: ReactElement<Control>;
};

export function Field({ label, description, error, className, children }: FieldProps) {
  const fallback = useId();
  const id = children.props.id ?? fallback;
  const describedBy = [
    children.props["aria-describedby"],
    description && id + "-hint",
    error && id + "-error",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div data-slot="field" className={cn("grid min-w-0 gap-2", className)}>
      <Label htmlFor={id}>
        {label}
        {children.props.required && (
          <span aria-hidden="true" className="ml-1 text-destructive">
            *
          </span>
        )}
      </Label>
      {cloneElement(children, {
        id,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : children.props["aria-invalid"],
      })}
      {description && (
        <p className="text-[13px] text-muted-foreground" id={id + "-hint"}>
          {description}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-[13px] text-destructive"
          id={id + "-error"}
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
