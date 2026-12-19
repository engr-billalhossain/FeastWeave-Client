"use client";

import { useState } from "react";
import { PublicNavbar } from "@/components/public/navbar";
import { Button } from "@/components/ui/button";
import { navigationSession, type Role } from "@/lib/navigation-session";

const states = ["Guest", "Loading", "Customer", "Manager", "Admin"] as const;

export function NavigationPreview() {
  const [state, setState] = useState<(typeof states)[number]>("Customer");
  const role: Role | undefined = state === "Guest" || state === "Loading" ? undefined : state;
  const session = navigationSession(
    {
      isPending: state === "Loading",
      data: role ? { user: { name: "Billal Hossain", email: "billal@gmail.com" } } : null,
    },
    role,
    async () => {
      setState("Guest");
      return { error: null };
    },
  );
  return (
    <>
      <PublicNavbar session={session} />
      <main className="public-container py-12">
        <p className="eyebrow text-gold">Development only</p>
        <h1 className="mt-4 editorial text-4xl">Navigation preview</h1>
        <p className="my-6 max-w-lg text-muted-foreground">
          These examples change the navbar on this page only. No session is created and dashboards
          remain private.
        </p>
        <div role="group" aria-label="Preview account" className="flex flex-wrap gap-3">
          {states.map((name) => (
            <Button
              key={name}
              aria-pressed={name === state}
              variant={name === state ? "default" : "outline"}
              onClick={() => setState(name)}
            >
              {name}
            </Button>
          ))}
        </div>
      </main>
    </>
  );
}
