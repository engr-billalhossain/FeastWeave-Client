"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, motion } from "motion/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Check,
  ChevronRight,
  Menu as MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { toast } from "sonner";
import { ProfileMenu } from "@/components/public/profile-menu";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { usePrefersReducedMotion } from "@/components/ui/motion";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { dashboardNavigation } from "@/lib/dashboard-navigation";
import { dashboardPaths } from "@/lib/navigation-session";
import { authClient } from "@/lib/auth-client";
import { getNotifications, markNotificationRead, type AppNotification } from "@/lib/notifications";
import { cn } from "@/lib/utils";

function NavigationLinks({
  role,
  pathname,
  collapsed = false,
  onNavigate,
}: {
  role: "Customer" | "Manager" | "Admin";
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  return (
    <nav aria-label="Dashboard" className="space-y-1">
      {dashboardNavigation(role).map(({ section, label, href, icon: Icon }) => {
        const active =
          pathname === href || (section !== "overview" && pathname.startsWith(href + "/"));
        return (
          <Link
            key={section}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? label : undefined}
            className={cn(
              "group relative flex min-h-11 items-center gap-3 overflow-hidden rounded-xl px-3 text-sm font-medium transition-colors",
              active
                ? "bg-[#eaf1eb] text-[#214d3d]"
                : "text-[#65746b] hover:bg-[#f1f4f0] hover:text-[#214d3d]",
              collapsed && "justify-center px-0",
            )}
          >
            {active && (
              <motion.span
                aria-hidden="true"
                layoutId={`dashboard-active-${role}`}
                transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
                className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#387457]"
              />
            )}
            <Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.8} />
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.span
                  initial={reduced ? false : { opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduced ? undefined : { opacity: 0, x: -5 }}
                  transition={{ duration: reduced ? 0 : 0.16 }}
                  className="truncate"
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>
        );
      })}
    </nav>
  );
}

function NotificationMenu() {
  const account = useDashboardAccount();
  const queries = useQueryClient();
  const key = ["notifications", account.user.id];
  const notifications = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getNotifications(signal),
    retry: false,
    staleTime: 10_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const markRead = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: ({ id, readAt }) => {
      queries.setQueryData<Awaited<ReturnType<typeof getNotifications>>>(key, (current) =>
        current
          ? {
              ...current,
              data: current.data.map((item) => (item.id === id ? { ...item, readAt } : item)),
            }
          : current,
      );
      void queries.invalidateQueries({ queryKey: key });
    },
    onError: (error: Error) => toast.error(error.message || "Couldn’t update the notification."),
  });
  const unreadCount =
    notifications.data?.meta?.unreadTotal ??
    notifications.data?.data.filter((item) => !item.readAt).length ??
    0;

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
          className="relative rounded-xl text-[#59675f]"
        >
          <Bell aria-hidden="true" className="size-[19px]" strokeWidth={1.8} />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 grid min-h-4 min-w-4 place-items-center rounded-full bg-[#a43f34] px-1 text-[9px] leading-none font-bold text-white"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={10}
          collisionPadding={12}
          aria-label="Notifications"
          className="z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-[#e7e9e4] bg-white p-2 shadow-xl motion-safe:animate-in motion-safe:duration-150 motion-safe:zoom-in-95 motion-safe:fade-in"
        >
          <div className="flex items-center justify-between px-3 py-2">
            <p className="font-heading text-sm font-semibold text-[#23372f]">Notifications</p>
            <span className="text-xs text-[#68766e]" aria-live="polite">
              {unreadCount} unread
            </span>
          </div>
          {account.role !== "Admin" && (
            <Menu.Item asChild>
              <Link
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-forest hover:bg-secondary"
                href={dashboardPaths[account.role] + "/messages"}
              >
                View all messages
              </Link>
            </Menu.Item>
          )}
          <Menu.Separator className="my-1 h-px bg-[#edf0eb]" />
          {notifications.isPending ? (
            <div role="status" className="px-3 py-7 text-center text-sm text-[#68766e]">
              Loading notifications…
            </div>
          ) : notifications.isError ? (
            <div className="px-3 py-5 text-center">
              <p role="alert" className="text-sm text-rose-800">
                {notifications.error.message || "Couldn’t load notifications."}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void notifications.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : notifications.data.data.length ? (
            <div className="max-h-[min(24rem,65dvh)] overflow-y-auto">
              {notifications.data.data.map((item) => (
                <NotificationItem
                  key={item.id}
                  item={item}
                  busy={markRead.isPending}
                  onRead={() => markRead.mutate(item.id)}
                />
              ))}
            </div>
          ) : (
            <div className="px-3 py-7 text-center">
              <span className="mx-auto grid size-10 place-items-center rounded-full bg-[#f3f5f1] text-muted-foreground">
                <Bell aria-hidden="true" className="size-4" />
              </span>
              <p className="mt-3 text-sm font-medium text-[#4c5c53]">You’re all caught up</p>
              <p className="mt-1 text-xs text-[#7b8780]">
                Booking and payment updates will appear here.
              </p>
            </div>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function NotificationItem({
  item,
  busy,
  onRead,
}: {
  item: AppNotification;
  busy: boolean;
  onRead: () => void;
}) {
  const unread = !item.readAt;
  const account = useDashboardAccount();
  const router = useRouter();
  return (
    <Menu.Item
      disabled={busy && unread}
      onSelect={(event) => {
        if (unread) {
          event.preventDefault();
          if (!busy) onRead();
        } else if (account.role !== "Admin") {
          router.push(dashboardPaths[account.role] + "/bookings/" + item.bookingId);
        }
      }}
      aria-label={`${item.summary}${unread ? ", unread. Select to mark as read." : ", read."}`}
      className="group flex min-h-16 cursor-pointer items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors outline-none hover:bg-[#f5f7f4] focus-visible:bg-[#f5f7f4] data-[disabled]:cursor-default data-[disabled]:opacity-70"
    >
      <span
        aria-hidden="true"
        className={`mt-1.5 size-2 shrink-0 rounded-full ${unread ? "bg-[#387457]" : "bg-transparent"}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-snug text-[#34473c]">{item.summary}</span>
        <span className="mt-1 block text-xs text-muted-foreground">
          {formatNotificationDate(item.createdAt)}
          {unread && <span className="ml-2 font-semibold text-[#387457]">Mark as read</span>}
        </span>
      </span>
      {item.readAt && (
        <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground" />
      )}
    </Menu.Item>
  );
}

function formatNotificationDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recent update";
  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function Breadcrumbs({
  role,
  pathname,
}: {
  role: "Customer" | "Manager" | "Admin";
  pathname: string;
}) {
  const items = dashboardNavigation(role);
  const active = [...items]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(item.href + "/"));
  const label = active?.label ?? "Overview";
  const root = dashboardPaths[role];
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
      <Link href={root} className="shrink-0 text-[#77837c] transition-colors hover:text-forest">
        Dashboard
      </Link>
      {pathname !== root && (
        <>
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-[#a2aca5]" />
          <span aria-current="page" className="truncate font-medium text-[#34473c]">
            {label}
          </span>
        </>
      )}
    </nav>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const account = useDashboardAccount();
  const pathname = usePathname();
  const router = useRouter();
  const queries = useQueryClient();
  const reduced = usePrefersReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const session = {
    status: "authenticated" as const,
    user: account.user,
    role: account.role,
    signOut: () => authClient.signOut(),
  };
  const current = dashboardNavigation(account.role).find(
    (item) => pathname === item.href || pathname.startsWith(item.href + "/"),
  );

  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        toast.error("Couldn’t log out. Please try again.");
        return;
      }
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
    <div className="min-h-dvh bg-[#f7f8f6] text-[#27352e]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-white px-4 py-3 text-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh print:block">
        <motion.aside
          data-workspace-nav
          aria-label={`${account.role} workspace navigation`}
          initial={false}
          animate={{ width: collapsed ? 88 : 264 }}
          transition={{ duration: reduced ? 0 : 0.22, ease: "easeInOut" }}
          className="sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto border-r border-[#e7eae5] bg-white px-3 py-5 lg:flex"
        >
          <div className={cn("flex h-12 items-center", collapsed ? "justify-center" : "px-2")}>
            <Link
              href={dashboardPaths[account.role]}
              aria-label="FeastWeave dashboard"
              className="flex items-center gap-2.5"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#214d3d] font-heading text-xs font-bold tracking-wide text-white">
                FW
              </span>
              {!collapsed && (
                <span className="font-heading text-[17px] font-bold tracking-[-0.04em] text-[#23372f]">
                  FeastWeave
                </span>
              )}
            </Link>
          </div>
          <div className={cn("mt-9 mb-3 px-3", collapsed && "sr-only")}>
            <p className="text-[10px] font-bold tracking-[0.15em] text-[#9aa49d] uppercase">
              Workspace
            </p>
          </div>
          <NavigationLinks role={account.role} pathname={pathname} collapsed={collapsed} />
          <div className="mt-auto border-t border-[#edf0eb] pt-4">
            <div className={cn("mb-3 rounded-xl bg-[#f7f8f6] p-3", collapsed && "hidden")}>
              <p className="text-xs font-semibold text-[#46584c]">{account.role} workspace</p>
              <Link
                href="/"
                className="mt-1 inline-block text-sm font-medium text-forest hover:underline"
              >
                Return to FeastWeave
              </Link>
            </div>
            <Button
              variant="ghost"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "w-full justify-start rounded-xl text-muted-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="size-[18px]" />
              ) : (
                <>
                  <PanelLeftClose aria-hidden="true" className="size-[18px]" />
                  <span className="text-sm">Collapse sidebar</span>
                </>
              )}
            </Button>
          </div>
        </motion.aside>

        <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-[#e7eae5] bg-white/95 px-4 backdrop-blur-md sm:px-7 lg:px-9 print:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
                <DrawerTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Open dashboard navigation"
                    className="rounded-xl text-[#526359] lg:hidden"
                  >
                    <MenuIcon aria-hidden="true" className="size-5" />
                  </Button>
                </DrawerTrigger>
                <DrawerContent
                  side="left"
                  className="bg-white px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
                >
                  <DrawerTitle className="sr-only">Dashboard navigation</DrawerTitle>
                  <DrawerDescription className="sr-only">
                    Navigate your {account.role.toLowerCase()} workspace.
                  </DrawerDescription>
                  <Link
                    href={dashboardPaths[account.role]}
                    className="mb-8 flex min-h-11 items-center gap-2.5"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-[#214d3d] font-heading text-xs font-bold text-white">
                      FW
                    </span>
                    <span className="font-heading text-[17px] font-bold tracking-[-0.04em] text-[#23372f]">
                      FeastWeave
                    </span>
                  </Link>
                  <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.15em] text-[#9aa49d] uppercase">
                    Workspace
                  </p>
                  <NavigationLinks
                    role={account.role}
                    pathname={pathname}
                    onNavigate={() => setDrawerOpen(false)}
                  />
                </DrawerContent>
              </Drawer>
              <div className="hidden min-w-0 sm:block">
                <Breadcrumbs role={account.role} pathname={pathname} />
                <p className="mt-0.5 truncate font-heading text-[13px] font-semibold text-[#34473c]">
                  {current?.label ?? "Overview"}
                </p>
              </div>
              <div className="min-w-0 sm:hidden">
                <Breadcrumbs role={account.role} pathname={pathname} />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <NotificationMenu />
              <span aria-hidden="true" className="mx-1 hidden h-7 w-px bg-[#e7eae5] sm:block" />
              <ProfileMenu session={session} busy={busy} logout={() => void logout()} />
            </div>
          </header>

          <main
            id="main"
            className="mx-auto w-full max-w-[1560px] min-w-0 flex-1 px-4 py-6 wrap-anywhere sm:px-7 sm:py-8 lg:px-9 lg:py-9"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                initial={reduced ? false : { opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>
          <footer className="border-t border-[#e7eae5] px-4 py-4 text-center text-xs text-muted-foreground sm:px-7 lg:px-9 print:hidden">
            <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-3">
              <span>FeastWeave workspace</span>
              <span className="hidden sm:inline">Made for thoughtful gatherings</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
