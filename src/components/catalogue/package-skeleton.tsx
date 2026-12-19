import { Skeleton } from "@/components/ui/skeleton";

export function PackageSkeleton() {
  return (
    <div
      role="status"
      className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-14"
    >
      <span className="sr-only">Loading package details</span>
      <div className="grid gap-9">
        <Skeleton className="aspect-[4/3] w-full rounded-2xl sm:aspect-[3/2]" />
        <div className="grid gap-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-4/5 max-w-lg" />
          <Skeleton className="h-16 w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, item) => (
            <Skeleton key={item} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
      <Skeleton className="hidden h-96 rounded-2xl lg:block" />
    </div>
  );
}
