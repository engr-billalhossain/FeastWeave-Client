"use client";

import Link from "next/link";
import type { CustomerPayment } from "@/lib/customer-dashboard";
import type { ManagerPayment } from "@/lib/manager-bookings";
import { formatPrice } from "@/lib/catalogue";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerDescription,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";

export function paymentDate(value?: string | null, includeTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf())) return "—";
  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeZone: "Asia/Dhaka",
    ...(includeTime ? { timeStyle: "short" } : {}),
  }).format(date);
}

export function PaymentDetails({
  payment,
  role,
}: {
  payment: CustomerPayment | ManagerPayment;
  role: "customer" | "manager";
}) {
  const reference = payment.reference ?? payment.merchantTransactionId ?? payment.id;
  const rows = [
    ["Amount", formatPrice(payment.amountMinor)],
    ["Status", payment.status],
    ["Payment method", payment.method ?? "Online"],
    ["Provider reference", payment.providerReference ?? "—"],
    ["Initiated", paymentDate(payment.createdAt, true)],
    ...(payment.verifiedAt ? [["Verified", paymentDate(payment.verifiedAt, true)]] : []),
    ...(payment.refundedAt ? [["Refunded", paymentDate(payment.refundedAt, true)]] : []),
    ...(payment.reason ? [["Outcome", payment.reason]] : []),
  ];
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <button
          type="button"
          className="min-h-11 text-left font-semibold wrap-anywhere text-forest underline underline-offset-4"
          aria-label={"Payment details for " + reference}
        >
          {reference}
        </button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Payment details</DrawerTitle>
          <DrawerDescription>{reference} · Dhaka time</DrawerDescription>
        </DrawerHeader>
        <dl className="grid gap-4 rounded-2xl border bg-ivory p-5">
          {rows.map(([key, value]) => (
            <div key={key}>
              <dt className="text-xs text-muted-foreground">{key}</dt>
              <dd className="mt-1 font-semibold wrap-anywhere text-forest">{value}</dd>
            </div>
          ))}
        </dl>
        <Button asChild variant="outline" className="h-auto whitespace-normal">
          <Link href={"/dashboard/" + role + "/bookings/" + encodeURIComponent(payment.bookingId)}>
            Open booking {payment.bookingReference}
          </Link>
        </Button>
      </DrawerContent>
    </Drawer>
  );
}
