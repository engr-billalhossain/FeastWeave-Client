"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { Button } from "@/components/ui/button";
import { dashboardPaths } from "@/lib/navigation-session";

const actions = {
  Customer: { label: "Explore packages", href: dashboardPaths.Customer + "/packages" },
  Manager: { label: "Review bookings", href: dashboardPaths.Manager + "/bookings" },
  Admin: { label: "Manage categories", href: dashboardPaths.Admin + "/categories" },
};

export function DashboardWelcome({ detailed = false }: { detailed?: boolean }) {
  const { user, role } = useDashboardAccount();
  const action = actions[role];
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="eyebrow text-muted-foreground">{role} workspace</p>
        <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight wrap-anywhere text-primary sm:text-4xl">
          {detailed ? "Platform analytics" : `Welcome, ${user.name}`}
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {role === "Manager" && (
          <Button asChild variant="ghost" className="rounded-xl">
            <Link href="/packages">
              Explore packages <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" className="rounded-xl">
          <Link href={action.href}>
            {action.label} <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </header>
  );
}
