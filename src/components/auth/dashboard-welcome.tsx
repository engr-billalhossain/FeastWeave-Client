"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function DashboardWelcome() {
  const viewer = useDashboardAccount();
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
