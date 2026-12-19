"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { authPath } from "@/lib/auth";
import { useViewer } from "@/lib/auth-client";
import { dashboardPaths, type Role } from "@/lib/navigation-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function DashboardWelcome({ role }: { role: Role }) {
  const { viewer, pending, error, refetch } = useViewer();
  const router = useRouter();
  const currentRole = viewer?.role;
  useEffect(() => {
    if (pending) return;
    if (error && error.status !== 403) return;
    if (!currentRole) router.replace(authPath("/login", dashboardPaths[role]));
    else if (currentRole !== role) router.replace(dashboardPaths[currentRole]);
  }, [router, role, currentRole, pending, error]);
  if (error && error.status !== 403)
    return (
      <div className="space-y-4 text-center">
        <p role="alert">Your session could not be verified.</p>
        <Button onClick={() => void refetch()}>Check again</Button>
      </div>
    );
  if (pending || !viewer || viewer.role !== role)
    return <p role="status">Checking your session…</p>;
  return (
    <Card className="w-full max-w-xl text-center">
      <CardContent className="p-8 sm:p-12">
        <p className="eyebrow text-gold">{viewer.role} dashboard</p>
        <h1 className="mt-5 editorial text-4xl wrap-anywhere">Welcome, {viewer.user.name}</h1>
        <p className="mt-3 wrap-anywhere text-muted-foreground">{viewer.user.email}</p>
        <Button asChild className="mt-8 rounded-full">
          <Link href="/packages">
            Explore Catering Services <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
