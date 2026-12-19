"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Heart,
  MessageCircle,
  Package,
  Sparkles,
  Users,
} from "lucide-react";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { Button } from "@/components/ui/button";
import { ActivityTable, ChartContainer, MetricCard } from "@/components/dashboard/dashboard-ui";
import { dashboardPaths, type Role } from "@/lib/navigation-session";

const metrics: Record<Role, { label: string; note: string; icon: typeof CalendarDays }[]> = {
  Customer: [
    { label: "Upcoming bookings", note: "Your event plans at a glance", icon: CalendarDays },
    { label: "Saved caterers", note: "The options you love", icon: Heart },
    { label: "Messages", note: "Conversations about your events", icon: MessageCircle },
  ],
  Manager: [
    { label: "Bookings to review", note: "Your latest booking activity", icon: CalendarDays },
    { label: "Upcoming events", note: "What is coming up next", icon: Package },
    { label: "Guest reviews", note: "Feedback from your guests", icon: MessageCircle },
  ],
  Admin: [
    { label: "Categories", note: "Your catering catalogue", icon: Package },
    { label: "Customer accounts", note: "The FeastWeave community", icon: Users },
    { label: "Platform activity", note: "A view across the workspace", icon: Sparkles },
  ],
};

function primaryAction(role: Role) {
  if (role === "Customer") {
    return { label: "Explore catering", href: "/packages" };
  }
  if (role === "Manager") {
    return { label: "Review bookings", href: `${dashboardPaths.Manager}/bookings` };
  }
  return { label: "Manage categories", href: `${dashboardPaths.Admin}/categories` };
}

export function DashboardWelcome() {
  const viewer = useDashboardAccount();
  const action = primaryAction(viewer.role);
  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#7b8b80] uppercase">
            {viewer.role} workspace
          </p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-[2.4rem]">
            Welcome, {viewer.user.name}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#748078]">
            Here’s your workspace at a glance. Your activity and updates will find their place here.
          </p>
        </div>
        <Button asChild className="w-fit rounded-xl">
          <Link href={action.href}>
            {action.label}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </section>

      <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics[viewer.role].map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
        <ChartContainer
          title="Workspace activity"
          description="A considered view of the activity across your workspace."
        />
        <ActivityTable />
      </section>
    </div>
  );
}
