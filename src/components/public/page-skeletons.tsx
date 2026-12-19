import { Skeleton } from "@/components/ui/skeleton";

function LoadingNotice({ children }: { children: string }) {
  return (
    <span role="status" className="sr-only">
      {children}
    </span>
  );
}

export function AboutSkeleton() {
  return (
    <div className="public-container grid gap-10 py-14 md:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-20">
      <LoadingNotice>Loading about FeastWeave</LoadingNotice>
      <div className="grid gap-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-12 w-4/5 max-w-lg" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-4 w-11/12 max-w-md" />
        <Skeleton className="h-4 w-3/4 max-w-sm" />
        <div className="mt-4 flex gap-3">
          <Skeleton className="h-12 w-44 rounded-full" />
          <Skeleton className="h-12 w-36 rounded-full" />
        </div>
      </div>
      <div className="grid gap-3">
        <Skeleton className="aspect-[4/5] w-full rounded-2xl md:aspect-[3/4]" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function ContactSkeleton() {
  return (
    <div className="public-container grid gap-10 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-20">
      <LoadingNotice>Loading contact details</LoadingNotice>
      <div className="grid gap-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-12 w-4/5" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-4 w-2/3 max-w-sm" />
        <div className="mt-4 grid gap-3">
          <Skeleton className="h-11 w-72" />
          <Skeleton className="h-11 w-56" />
        </div>
        <Skeleton className="mt-6 aspect-[5/3] w-full rounded-2xl" />
      </div>
      <div className="grid gap-4 rounded-2xl border p-6">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-9 w-2/3" />
        {Array.from({ length: 4 }, (_, field) => (
          <Skeleton key={field} className="h-14 w-full" />
        ))}
        <Skeleton className="h-12 w-40 rounded-full" />
      </div>
    </div>
  );
}

export function PackageListSkeleton() {
  return (
    <div className="public-container flex-1 py-10 sm:py-16">
      <LoadingNotice>Loading catering services</LoadingNotice>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid w-full max-w-sm gap-3">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-12 w-full" />
        </div>
        <Skeleton className="hidden h-12 w-40 sm:block" />
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, card) => (
          <div key={card} className="grid gap-4 rounded-2xl border p-4">
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="grid w-full gap-6">
      <LoadingNotice>Checking your session and loading your workspace</LoadingNotice>
      <div className="grid gap-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-10 w-2/3 max-w-md" />
        <Skeleton className="h-4 w-1/2 max-w-sm" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, stat) => (
          <Skeleton key={stat} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}
