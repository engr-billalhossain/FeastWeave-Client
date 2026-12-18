import { ArrowUpRight, CookingPot } from "lucide-react";

import { HealthPanel } from "@/components/health-panel";
import { healthUrl } from "@/lib/health";

export default function Home() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8">
      <header className="flex items-center justify-between gap-4 border-b py-5 sm:py-7">
        <div className="flex items-center gap-2 font-heading text-xl font-extrabold tracking-tight text-primary sm:text-2xl">
          <CookingPot aria-hidden="true" className="size-7 text-chart-2" />
          FeastWeave
        </div>
        <a
          href={healthUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          View endpoint <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </header>
      <main className="py-10 sm:py-16">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
          Service health
        </h1>
        <p className="mt-3 mb-8 text-muted-foreground">
          Live checks from this browser to the FeastWeave API.
        </p>
        <HealthPanel />
      </main>
    </div>
  );
}
