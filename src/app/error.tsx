"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, TriangleAlert } from "lucide-react";

import { StatePanel } from "@/components/public/state-panel";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/motion";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Server errors arrive here with a safe message and a digest for logs.
    if (process.env.NODE_ENV === "development") console.error(error);
  }, [error]);

  const reference =
    error && typeof error === "object" && "digest" in error && typeof error.digest === "string"
      ? error.digest.slice(0, 12)
      : null;

  return (
    <Reveal className="flex flex-1">
      <StatePanel
        icon={TriangleAlert}
        eyebrow="Something went wrong"
        title="This page couldn’t be served."
        description="A temporary problem interrupted the page. Try again, or return to a place you know. If it keeps happening, our team can help."
      >
        <Button onClick={retry}>
          <RefreshCw aria-hidden="true" /> Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Return home</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/contact">Contact support</Link>
        </Button>
        {reference && (
          <p className="w-full text-xs text-muted-foreground">
            Reference for support: <span className="font-mono">{reference}</span>
          </p>
        )}
      </StatePanel>
    </Reveal>
  );
}
