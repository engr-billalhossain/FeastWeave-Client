"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { PackageCard } from "@/components/catalogue/package-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getSaved, setSaved, getReviews, moderateReview, type Review } from "@/lib/workspace";
import { getNotifications, markNotificationRead } from "@/lib/notifications";
import { getManagerProfile } from "@/lib/manager-profile";
import { dashboardSection, type DashboardNavigationItem } from "@/lib/dashboard-navigation";
import { dashboardPaths, type Role } from "@/lib/navigation-session";
import { ConfirmationDialog } from "./dashboard-ui";

const panel = "min-w-0 rounded-2xl border bg-white p-5 shadow-card sm:p-6";
const date = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" });

function Results({
  query,
  children,
  empty,
  item,
  page,
  onPage,
}: {
  query: {
    isPending: boolean;
    isError: boolean;
    refetch: () => unknown;
    data?: { meta?: { totalPages: number }; data: unknown[] };
  };
  children: ReactNode;
  empty?: ReactNode;
  item: DashboardNavigationItem;
  page: number;
  onPage: (page: number) => void;
}) {
  const total = query.data?.meta?.totalPages ?? 0;
  if (query.isPending)
    return (
      <div role="status" aria-label={"Loading " + item.label} className="space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
  if (query.isError)
    return (
      <div className={panel}>
        <p role="alert">Couldn’t load {item.label.toLowerCase()}.</p>
        <Button className="mt-3" variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  return (
    <>
      {query.data?.data.length ? (
        children
      ) : (
        <EmptyState icon={item.icon} title={item.emptyTitle} description={item.emptyDescription}>
          {empty}
        </EmptyState>
      )}
      {(page > 1 || total > 1) && (
        <nav
          aria-label={item.label + " pages"}
          className="flex flex-wrap items-center justify-between gap-3 text-sm"
        >
          <Button variant="outline" disabled={page === 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          Page {page} of {Math.max(total, page)}
          <Button variant="outline" disabled={page >= total} onClick={() => onPage(page + 1)}>
            Next
          </Button>
        </nav>
      )}
    </>
  );
}

function Saved({ item }: { item: DashboardNavigationItem }) {
  const { user } = useDashboardAccount();
  const [page, onPage] = useState(1);
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["wishlist", user.id, page],
    queryFn: ({ signal }) => getSaved(page, signal),
    retry: false,
  });
  const remove = useMutation({
    mutationFn: (id: string) => setSaved(id, false),
    onSuccess: (_, id) => {
      cache.setQueryData(["wishlist-item", user.id, id], false);
      if (page > 1 && query.data?.data.length === 1) onPage(page - 1);
      void cache.invalidateQueries({ queryKey: ["wishlist", user.id] });
      toast.success("Removed from saved packages.");
    },
  });
  return (
    <Results
      {...{ query, item, page, onPage }}
      empty={
        <Button asChild>
          <Link href="/packages">Explore packages</Link>
        </Button>
      }
    >
      {remove.isError && <p role="alert">{remove.error.message}</p>}
      <div className="grid items-start gap-6 md:grid-cols-2 2xl:grid-cols-3">
        {query.data?.data.map(({ offer, packageId }) => (
          <div key={packageId} className="min-w-0 space-y-2">
            {offer ? (
              <PackageCard offer={offer} />
            ) : (
              <div className={panel}>This menu is currently unavailable.</div>
            )}
            <ConfirmationDialog
              trigger={
                <Button variant="ghost" disabled={remove.isPending}>
                  Remove from saved
                </Button>
              }
              title="Remove saved package?"
              description={offer?.name ?? "This unavailable package will leave your list."}
              confirmLabel="Remove"
              onConfirm={() => remove.mutate(packageId)}
            />
          </div>
        ))}
      </div>
    </Results>
  );
}

function Inbox({ item }: { item: DashboardNavigationItem }) {
  const { user, role } = useDashboardAccount();
  const [page, onPage] = useState(1);
  const cache = useQueryClient();
  const key = ["notifications", user.id];
  const query = useQuery({
    queryKey: page === 1 ? key : [...key, page],
    queryFn: ({ signal }) => getNotifications(signal, false, page),
    retry: false,
    staleTime: 10000,
  });
  const mark = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  });
  return (
    <Results {...{ query, item, page, onPage }}>
      {mark.isError && <p role="alert">{mark.error.message}</p>}
      <ul className="divide-y rounded-2xl border bg-white">
        {query.data?.data.map((notice) => (
          <li key={notice.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="min-w-0 space-y-1">
              <p className="text-xs text-muted-foreground">
                {date.format(new Date(notice.createdAt))} · {notice.readAt ? "Read" : "Unread"}
              </p>
              <Link
                href={dashboardPaths[role] + "/bookings/" + notice.bookingId}
                className="font-semibold wrap-anywhere text-forest underline-offset-4 hover:underline"
              >
                {notice.summary}
              </Link>
            </div>
            {!notice.readAt && (
              <Button
                variant="outline"
                size="sm"
                disabled={mark.isPending}
                onClick={() => mark.mutate(notice.id)}
              >
                Mark as read
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Results>
  );
}

function Moderation({ review }: { review: Review }) {
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);
  const cache = useQueryClient();
  const save = useMutation({
    mutationFn: () => moderateReview(review, reason),
    onSuccess: () => {
      setOpen(false);
      setReason("");
      toast.success(review.published ? "Review hidden." : "Review published.");
      for (const key of ["reviews", "testimonials"])
        void cache.invalidateQueries({ queryKey: [key] });
    },
  });
  const action = review.published ? "Hide review" : "Publish review";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {action}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{action}?</DialogTitle>
        <DialogDescription>
          {review.published
            ? "This will remove the feedback from public and manager views."
            : "Check the text for contact details and private information before publishing."}
        </DialogDescription>
        <label className="space-y-2 text-sm font-medium">
          Reason for this decision
          <Textarea
            value={reason}
            maxLength={1000}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        {save.isError && (
          <p role="alert" className="text-sm text-rose-800">
            {save.error.message}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button
            loading={save.isPending}
            disabled={reason.trim().length < 3}
            onClick={() => save.mutate()}
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Reviews({ item }: { item: DashboardNavigationItem }) {
  const { user, role } = useDashboardAccount();
  const [page, onPage] = useState(1);
  const query = useQuery({
    queryKey: ["reviews", user.id, role, page],
    queryFn: ({ signal }) => getReviews(page, signal),
    retry: false,
  });
  return (
    <Results {...{ query, item, page, onPage }}>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {query.data?.data.map((review) => (
          <article className={panel} key={review.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-lg font-semibold wrap-anywhere">
                {review.packageName}
              </h2>
              <strong className="text-forest">{review.rating} / 5</strong>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {date.format(new Date(review.createdAt))} ·{" "}
              {review.published ? "Published" : "Private until approved"}
            </p>
            <p className="my-4 wrap-anywhere whitespace-pre-wrap">{review.feedback}</p>
            {role === "Admin" && <Moderation review={review} />}
          </article>
        ))}
      </div>
    </Results>
  );
}

function BusinessAccess() {
  const { user } = useDashboardAccount();
  const profile = useQuery({
    queryKey: ["manager-profile", user.id],
    queryFn: ({ signal }) => getManagerProfile(signal),
    retry: false,
  });
  if (profile.isPending)
    return <Skeleton role="status" aria-label="Loading business access" className="h-48" />;
  if (profile.isError)
    return (
      <div role="alert">
        Couldn’t load business access. <Button onClick={() => void profile.refetch()}>Retry</Button>
      </div>
    );
  const business = profile.data.business;
  return (
    <section className={panel + " max-w-3xl space-y-4"}>
      <h2 className="editorial text-3xl wrap-anywhere">
        {business?.name ?? "Business access pending"}
      </h2>
      <p>
        {business?.authorized
          ? "Authorized to manage packages"
          : "An administrator must authorize the business before package publication."}
      </p>
      <dl className="border-y py-4">
        <dt className="text-sm text-muted-foreground">Assigned catering manager</dt>
        <dd className="font-semibold wrap-anywhere">
          {user.name} · {user.email}
        </dd>
      </dl>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/dashboard/manager/profile">Manage business profile</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/contact">Request access support</Link>
        </Button>
      </div>
    </section>
  );
}

export function DashboardSectionPage({ role, section }: { role: Role; section: string }) {
  const item = dashboardSection(role, section);
  if (!item) throw new Error("Unknown dashboard section.");
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow text-forest">{role} workspace</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
          {item.label}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{item.description}</p>
      </header>
      {item.section === "favorites" && <Saved item={item} />}
      {item.section === "messages" && <Inbox item={item} />}
      {item.section === "reviews" && <Reviews item={item} />}
      {item.section === "team" && <BusinessAccess />}
    </div>
  );
}
