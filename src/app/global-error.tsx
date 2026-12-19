"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import "./globals.css";

// This replaces the root layout, so it must provide its own document shell.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-ivory font-sans text-foreground">
        <title>Something went wrong | FeastWeave</title>
        <main className="public-container flex min-h-dvh items-center justify-center py-16">
          <div className="max-w-lg text-center">
            <p className="eyebrow text-gold">FeastWeave · Unexpected error</p>
            <h1 className="mt-4 editorial text-4xl">We couldn’t set the table.</h1>
            <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted-foreground">
              Something interrupted the page before it could load. Try once more, or come back to
              the home page.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={retry}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-deep"
              >
                <RefreshCw aria-hidden="true" className="size-4" /> Try again
              </button>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center rounded-lg border border-primary/70 px-5 py-2.5 text-sm font-semibold text-primary hover:bg-secondary"
              >
                Return home
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
