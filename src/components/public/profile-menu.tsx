"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LayoutDashboard, LoaderCircle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardPaths, type NavigationSession } from "@/lib/navigation-session";
import { cn } from "@/lib/utils";

type Account = Extract<NavigationSession, { status: "authenticated" }>;

function Avatar({ user }: Pick<Account, "user">) {
  const [failed, setFailed] = useState<string>();
  const initials = (user.name.trim() || user.email)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-champagne text-sm font-semibold text-champagne-foreground"
    >
      {user.image && user.image !== failed ? (
        <Image
          src={user.image}
          width={40}
          height={40}
          unoptimized
          alt=""
          referrerPolicy="no-referrer"
          className="size-10 object-cover"
          onError={() => setFailed(user.image ?? undefined)}
        />
      ) : (
        initials
      )}
    </span>
  );
}

export function AccountSummary({ session: { user, role } }: { session: Account }) {
  return (
    <div className="flex min-w-0 items-center gap-3 py-3">
      <Avatar user={user} />
      <div className="min-w-0 text-left text-sm">
        <p className="truncate font-semibold text-primary">{user.name || user.email}</p>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        <p className="mt-1 text-xs font-medium text-gold">{role}</p>
      </div>
    </div>
  );
}

const item =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-primary outline-none data-highlighted:bg-accent data-highlighted:ring-2 data-highlighted:ring-inset data-highlighted:ring-primary data-disabled:pointer-events-none data-disabled:opacity-60";

export function ProfileMenu({
  session,
  busy,
  logout,
}: {
  session: Account;
  busy: boolean;
  logout: () => void;
}) {
  const { user, role } = session;
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger asChild>
        <Button
          variant="ghost"
          aria-label={`Profile menu for ${user.name || user.email}`}
          aria-busy={busy}
          className="group rounded-full p-0.5 lg:pr-3"
        >
          <Avatar user={user} />
          <span className="hidden max-w-24 truncate lg:inline">
            {user.name.trim().split(/\s+/)[0] || "Account"}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="hidden size-4 transition-transform group-data-[state=open]:rotate-180 lg:block"
          />
        </Button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={10}
          collisionPadding={12}
          aria-label="Profile"
          className="z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border bg-popover p-2 shadow-lg motion-safe:animate-in motion-safe:duration-150 motion-safe:zoom-in-95 motion-safe:fade-in"
        >
          <Menu.Label asChild>
            <div className="px-2">
              <AccountSummary session={session} />
            </div>
          </Menu.Label>
          <Menu.Separator className="mb-1 h-px bg-border" />
          <Menu.Item asChild className={item}>
            <Link href={dashboardPaths[role]}>
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Dashboard
            </Link>
          </Menu.Item>
          <Menu.Item
            disabled={busy}
            onSelect={(event) => {
              event.preventDefault();
              logout();
            }}
            className={cn(item, "text-destructive")}
          >
            {busy ? (
              <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
            ) : (
              <LogOut className="size-4" aria-hidden="true" />
            )}{" "}
            Logout
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
