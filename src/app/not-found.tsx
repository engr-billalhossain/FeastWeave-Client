import Link from "next/link";
import type { Metadata } from "next";
import { Compass } from "lucide-react";

import { StatePanel } from "@/components/public/state-panel";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found | FeastWeave",
  description: "The page you were looking for is not available.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <StatePanel
      icon={Compass}
      eyebrow="404 · Page not found"
      title="This page has left the table."
      description="The address may be out of date, or the page may have moved. There are plenty of other places to start."
    >
      <Button asChild>
        <Link href="/">Return home</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/packages">Browse catering services</Link>
      </Button>
      <Button asChild variant="ghost">
        <Link href="/contact">Contact us</Link>
      </Button>
    </StatePanel>
  );
}
