"use client";

import { Activity, createContext, useContext, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authError, authPath, safeReturnPath } from "@/lib/auth";
import { useViewer } from "@/lib/auth-client";
import { readDashboardAccount, type DashboardAccount } from "@/lib/dashboard-account";
import { dashboardPaths, type Role } from "@/lib/navigation-session";

const AccountContext = createContext<DashboardAccount | null>(null);

export function useDashboardAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("Dashboard access has not been verified.");
  return account;
}

export function DashboardProblem({ disabled = false }: { disabled?: boolean }) {
  return (
    <section className="space-y-5 text-center">
      <h1 className="editorial text-4xl">
        {disabled ? "Account unavailable" : "We couldn’t check your session"}
      </h1>
      <p role="alert">
        {disabled
          ? authError("ACCOUNT_UNAVAILABLE")
          : "Please check your connection and try again."}
      </p>
      {disabled ? (
        <Button asChild>
          <Link href="/">Return home</Link>
        </Button>
      ) : (
        <Button onClick={() => window.location.reload()}>Try again</Button>
      )}
    </section>
  );
}

type GuardProps = { role: Role; userId: string; children: ReactNode };

const checking = <p role="status">Checking your session…</p>;

function DashboardRedirect({
  href,
  resetSession = false,
}: {
  href: string;
  resetSession?: boolean;
}) {
  const router = useRouter();
  useEffect(() => {
    // If the cookie expired after restoration, the in-memory session could
    // otherwise send the user straight back here from the login form.
    if (resetSession) window.location.replace(href);
    else router.replace(href);
  }, [href, resetSession, router]);
  return checking;
}

export function DashboardGuard({ role, userId, children }: GuardProps) {
  const pathname = usePathname();
  const { viewer, pending, refetching, error } = useViewer();
  const login = authPath("/login", safeReturnPath(pathname) ?? dashboardPaths[role]);

  if (pending || (refetching && !viewer)) return checking;
  if (error && error.status !== 401) return <DashboardProblem disabled={error.status === 403} />;
  if (!viewer || error) return <DashboardRedirect href={login} />;
  if (viewer.user.id !== userId) return <DashboardProblem />;
  // A promotion can leave the browser with an older role than the server.
  // Let /me resolve the destination to avoid bouncing between dashboards.
  return (
    <AccountCheck
      key={`${userId}:${role}:${viewer.role}`}
      userId={userId}
      role={role}
      login={login}
      refetching={refetching}
    >
      {children}
    </AccountCheck>
  );
}

function AccountCheck({
  userId,
  role,
  login,
  refetching,
  children,
}: GuardProps & { login: string; refetching: boolean }) {
  const access = useQuery({
    queryKey: ["dashboard", userId, role],
    queryFn: ({ signal }) => readDashboardAccount(signal),
    enabled: !refetching,
    retry: false,
    gcTime: 0,
  });
  if (access.isPaused) return <DashboardProblem />;
  if (access.isPending) return checking;
  if (access.isError) return <DashboardProblem />;
  if (access.data.status === "disabled") return <DashboardProblem disabled />;
  if (access.data.status === "guest") return <DashboardRedirect href={login} resetSession />;
  const { account } = access.data;
  if (account.user.id !== userId) return <DashboardProblem />;
  if (account.role !== role) return <DashboardRedirect href={dashboardPaths[account.role]} />;
  // Keep a verified user's drafts hidden while the session and /me are rechecked.
  const refreshing = refetching || access.isFetching;
  return (
    <>
      {refreshing && checking}
      <Activity mode={refreshing ? "hidden" : "visible"}>
        <AccountContext value={account}>{children}</AccountContext>
      </Activity>
    </>
  );
}
