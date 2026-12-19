import Link from "next/link";
import { LockKeyhole } from "lucide-react";

import { StatePanel } from "@/components/public/state-panel";
import { Button } from "@/components/ui/button";

export default function Unauthorized() {
  return (
    <StatePanel
      icon={LockKeyhole}
      eyebrow="401 · Access restricted"
      title="This seat is reserved."
      description="Please sign in to open your dashboard. If you are already signed in, your account may not have access to this area — private booking details stay hidden."
    >
      <Button asChild>
        <Link href="/login">Sign in</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/">Return home</Link>
      </Button>
      <Button asChild variant="ghost">
        <Link href="/contact">Contact support</Link>
      </Button>
    </StatePanel>
  );
}
