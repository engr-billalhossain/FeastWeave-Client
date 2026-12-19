"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, ChevronRight, LayoutDashboard, LogOut, Menu } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { usePrefersReducedMotion } from "@/components/ui/motion";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardPaths, guest, type NavigationSession } from "@/lib/navigation-session";
import { currentLink, publicLinks } from "@/lib/public-site";
import { AccountSummary, ProfileMenu } from "./profile-menu";
import { Wordmark } from "./wordmark";

function DesktopLinks({ pathname }: { pathname: string }) {
  const reduced = usePrefersReducedMotion();
  return (
    <nav aria-label="Main" className="hidden items-center gap-7 lg:flex xl:gap-10">
      {publicLinks.map(({ href, label }) => {
        const current = currentLink(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current}
            className="relative flex min-h-12 items-center rounded-sm text-[15px] font-medium text-foreground/80 transition-colors hover:text-primary aria-[current]:font-semibold aria-[current]:text-primary"
          >
            {label}
            {current && (
              <motion.span
                aria-hidden="true"
                layoutId={reduced ? undefined : "public-navigation"}
                transition={{ duration: reduced ? 0 : 0.24, ease: "easeOut" }}
                className="absolute inset-x-0 bottom-0.5 h-0.5 rounded-full bg-gold forced-colors:bg-[Highlight]"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

type Actions = {
  session: NavigationSession;
  busy: boolean;
  logout: () => void;
};

function LoadingAccount() {
  return (
    <div role="status">
      <span className="sr-only">Loading account</span>
      <Skeleton className="h-11 w-11 rounded-full lg:w-32" />
    </div>
  );
}

function MobileNavigation({ pathname, session, busy, logout }: Actions & { pathname: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Open navigation"
          className="border border-primary/25 lg:hidden"
        >
          <Menu aria-hidden="true" className="size-5" />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="w-[min(100%,24rem)] bg-ivory px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <DrawerTitle className="sr-only">Navigation</DrawerTitle>
        <DrawerDescription className="sr-only">
          Browse FeastWeave and manage your account.
        </DrawerDescription>
        <div className="mr-9">
          <DrawerClose asChild>
            <Wordmark />
          </DrawerClose>
        </div>
        <nav aria-label="Mobile" className="divide-y border-y">
          {publicLinks.map(({ href, label }) => (
            <DrawerClose asChild key={href}>
              <Link
                href={href}
                aria-current={currentLink(pathname, href)}
                className="flex min-h-15 items-center justify-between gap-2 py-3 text-base font-medium text-primary hover:text-gold aria-[current]:font-bold aria-[current]:underline aria-[current]:decoration-gold aria-[current]:decoration-2 aria-[current]:underline-offset-8"
              >
                {label}
                <ChevronRight className="size-4 text-gold" aria-hidden="true" />
              </Link>
            </DrawerClose>
          ))}
        </nav>
        <div className="mt-auto grid gap-3">
          {session.status === "pending" && <LoadingAccount />}
          {session.status === "guest" && (
            <>
              <DrawerClose asChild>
                <Button asChild variant="outline" className="rounded-full">
                  <Link href="/login">Login</Link>
                </Button>
              </DrawerClose>
              <DrawerClose asChild>
                <Button asChild className="rounded-full">
                  <Link href="/register">
                    Register <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
              </DrawerClose>
            </>
          )}
          {session.status === "authenticated" && (
            <>
              <AccountSummary session={session} />
              <DrawerClose asChild>
                <Button asChild className="rounded-full">
                  <Link href={dashboardPaths[session.role]}>
                    <LayoutDashboard aria-hidden="true" />
                    Dashboard
                  </Link>
                </Button>
              </DrawerClose>
              <Button variant="ghost" className="text-destructive" loading={busy} onClick={logout}>
                {!busy && <LogOut aria-hidden="true" />}Logout
              </Button>
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export function PublicNavbar({ session = guest }: { session?: NavigationSession }) {
  const pathname = usePathname();
  const router = useRouter();
  const queries = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function logout() {
    if (session.status !== "authenticated" || busy) return;
    setBusy(true);
    try {
      const result = await session.signOut();
      if (result.error) throw result.error;
      queries.clear();
      router.refresh();
      toast.success("You’ve logged out.");
    } catch {
      toast.error("Couldn’t log out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-ivory/95 backdrop-blur-md">
      <div className="public-container flex h-[4.5rem] items-center justify-between gap-2 lg:grid lg:h-[5.5rem] lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
        <Wordmark />
        <DesktopLinks pathname={pathname} />
        <div className="flex items-center gap-2 justify-self-end sm:gap-3">
          {session.status === "pending" && <LoadingAccount />}
          {session.status === "guest" && (
            <>
              <Button
                asChild
                variant="ghost"
                className="hidden rounded-full px-3 min-[360px]:inline-flex lg:px-5"
              >
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild className="hidden rounded-full px-6 lg:inline-flex">
                <Link href="/register">
                  Register <ArrowUpRight aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
          {session.status === "authenticated" && (
            <ProfileMenu session={session} busy={busy} logout={logout} />
          )}
          <MobileNavigation
            key={pathname}
            pathname={pathname}
            session={session}
            busy={busy}
            logout={logout}
          />
        </div>
      </div>
    </header>
  );
}
