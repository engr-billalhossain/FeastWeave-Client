import Link from "next/link";
import { ArrowUpRight, PanelsTopLeft, SwatchBook } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/public/wordmark";
import { HealthPanel } from "@/components/health-panel";
import { healthUrl } from "@/lib/health";

export const metadata = {
  title: "Service health | FeastWeave",
  description: "Check the connection between FeastWeave and its API.",
  robots: { index: false, follow: false },
};

export default function HealthPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8">
      <header className="flex items-center justify-between gap-4 border-b py-5 sm:py-7">
        <Wordmark />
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
        {process.env.NODE_ENV === "development" && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link href="/dev/design-system">
                <SwatchBook aria-hidden="true" />
                Design system
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dev/navigation">
                <PanelsTopLeft aria-hidden="true" />
                Navigation preview
              </Link>
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
