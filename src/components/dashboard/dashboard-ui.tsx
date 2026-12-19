import type { ReactElement, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Activity, Check } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value = "—",
  note,
  icon: Icon,
}: {
  label: string;
  value?: string;
  note: string;
  icon: LucideIcon;
}) {
  return (
    <article className="rounded-2xl border border-[#e7e9e4] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#68746d]">{label}</p>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eef4ef] text-forest">
          <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 font-heading text-3xl font-semibold tracking-tight text-[#23372f]">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#78837d]">{note}</p>
    </article>
  );
}

export function ChartContainer({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]",
        className,
      )}
      aria-label={title}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#edf0eb] px-5 py-5 sm:px-6">
        <div>
          <h2 className="font-heading text-base font-semibold text-[#23372f]">{title}</h2>
          <p className="mt-1 text-sm text-[#78837d]">{description}</p>
        </div>
      </div>
      <div className="min-h-64 p-5 sm:p-6">
        {children ?? (
          <div className="relative grid min-h-56 place-items-center overflow-hidden rounded-xl border border-dashed border-[#dfe5df] bg-[#fbfcfa]">
            <div
              aria-hidden="true"
              className="absolute inset-0 [background-image:linear-gradient(to_right,#e9eee9_1px,transparent_1px),linear-gradient(to_bottom,#e9eee9_1px,transparent_1px)] [background-size:48px_48px] opacity-60"
            />
            <div className="relative flex max-w-xs flex-col items-center px-5 text-center">
              <span className="grid size-11 place-items-center rounded-full bg-white text-[#718078] shadow-sm ring-1 ring-[#e8ede8]">
                <Activity aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#4c5c53]">
                Insights will take shape here
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#7b8780]">
                Activity and trends will appear as your workspace grows.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function ActivityTable({
  title = "Recent activity",
  description = "The latest updates from your workspace.",
  emptyMessage = "New activity will appear here.",
}: {
  title?: string;
  description?: string;
  emptyMessage?: string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
      <div className="border-b border-[#edf0eb] px-5 py-5 sm:px-6">
        <h2 className="font-heading text-base font-semibold text-[#23372f]">{title}</h2>
        <p className="mt-1 text-sm text-[#78837d]">{description}</p>
      </div>
      <div className="px-3 py-3 sm:px-5">
        <Table label={title} className="min-w-[30rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Activity</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell colSpan={3} className="h-28 text-center text-sm text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

export function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-7">
      <span className="sr-only">Loading dashboard</span>
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-64 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-36 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export function ConfirmationDialog({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  onConfirm,
}: {
  trigger: ReactElement;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive" onClick={onConfirm}>
              {confirmLabel}
              <Check aria-hidden="true" className="size-4" />
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
