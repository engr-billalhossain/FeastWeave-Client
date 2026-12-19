"use client";

import Link from "next/link";
import { RefreshCw, Utensils } from "lucide-react";

import { StatePanel } from "@/components/public/state-panel";
import { Button } from "@/components/ui/button";

export default function PackagesError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <StatePanel
      icon={Utensils}
      eyebrow="Catering services · Unavailable"
      title="We couldn’t load the menus."
      description="The catalogue did not respond this time. Try again, or start again from the home page. Any filters you chose can be reapplied after the reload."
    >
      <Button onClick={retry}>
        <RefreshCw aria-hidden="true" /> Try again
      </Button>
      <Button asChild variant="outline">
        <Link href="/">Return home</Link>
      </Button>
    </StatePanel>
  );
}
