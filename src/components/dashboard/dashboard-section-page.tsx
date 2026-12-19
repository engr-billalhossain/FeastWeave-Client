import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { DashboardNavigationItem } from "@/lib/dashboard-navigation";
import { dashboardPaths, type Role } from "@/lib/navigation-session";

export function DashboardSectionPage({
  role,
  item,
}: {
  role: Role;
  item: DashboardNavigationItem;
}) {
  const explore = role === "Customer" && ["bookings", "favorites"].includes(item.section);
  return (
    <div className="space-y-7">
      <section>
        <p className="text-xs font-bold tracking-[0.16em] text-[#7b8b80] uppercase">
          {role} workspace
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-[2.4rem]">
          {item.label}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#748078]">{item.description}</p>
      </section>

      <section className="rounded-2xl border border-[#e7e9e4] bg-white px-5 py-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:px-7">
        <EmptyState
          icon={item.icon}
          title={item.emptyTitle}
          description={item.emptyDescription}
          className="min-h-72 justify-center"
        >
          {explore ? (
            <Button asChild className="rounded-xl">
              <Link href="/packages">
                Explore catering <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline" className="rounded-xl">
              <Link href={dashboardPaths[role]}>
                <ArrowLeft aria-hidden="true" />
                Back to overview
              </Link>
            </Button>
          )}
        </EmptyState>
      </section>
    </div>
  );
}
