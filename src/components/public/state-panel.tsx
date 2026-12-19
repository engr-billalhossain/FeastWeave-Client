import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// Shared shell for full-page 401/404/500 states. Presentational only so it can
// be reused by server components and client error boundaries alike.
export function StatePanel({
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="public-container flex flex-1 items-center justify-center py-16 sm:py-24">
      <div className="w-full max-w-xl text-center">
        <div className="mx-auto mb-6 grid size-16 place-items-center rounded-full bg-secondary text-primary">
          <Icon className="size-7" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <p className="eyebrow text-gold">{eyebrow}</p>
        <h1 className="mt-3 editorial text-4xl sm:text-5xl">{title}</h1>
        <p className="mx-auto mt-5 max-w-md leading-relaxed text-pretty text-muted-foreground">
          {description}
        </p>
        {children && <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>}
      </div>
    </section>
  );
}
