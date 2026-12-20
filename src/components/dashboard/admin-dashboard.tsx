"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDollarSign,
  CreditCard,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { useDashboardAccount } from "@/components/auth/dashboard-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { MetricCard } from "@/components/dashboard/metric-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AdminDashboardError,
  changeAdminUserRole,
  changeManagerAccess,
  createAdminIssue,
  getAdminPackage,
  getAdminPaymentSummary,
  listAdminBookings,
  listAdminIssues,
  listAdminManagers,
  listAdminPackages,
  listAdminTransactions,
  listAdminUsers,
  moderateAdminPackage,
  updateAdminIssue,
  type AdminBooking,
  type AdminIssue,
  type AdminPackage,
  type AdminTransaction,
  type AdminUser,
} from "@/lib/admin-dashboard";
import { controlStyles } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function useSearchTerm() {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);
  return { search, setSearch, term };
}

function formatMinor(value: string | number) {
  const minor = BigInt(value);
  const major = new Intl.NumberFormat("en-BD").format(minor / 100n);
  const fraction = minor % 100n;
  return `BDT ${major}${fraction ? "." + fraction.toString().padStart(2, "0") : ""}`;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(value + "T12:00:00+06:00")
    : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

function tone(status: string): "success" | "waiting" | "progress" | "destructive" | "neutral" {
  if (["Paid", "Active", "Authorized", "Public", "Allowed", "Resolved"].includes(status))
    return "success";
  if (["Pending", "Open", "Hidden", "Investigating"].includes(status)) return "waiting";
  if (["Confirmed", "Preparation", "In Progress"].includes(status)) return "progress";
  if (
    ["Failed", "Refunded", "Blocked", "Dismissed", "Inactive", "Rejected", "Cancelled"].includes(
      status,
    )
  )
    return "destructive";
  return "neutral";
}

function StatusBadge({ children }: { children: string }) {
  return <Badge variant={tone(children)}>{children}</Badge>;
}

function PageHeading({
  title,
  description,
  eyebrow = "Admin workspace",
}: {
  title: string;
  description: string;
  eyebrow?: string;
}) {
  return (
    <header className="mb-7">
      <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.04em] text-[#23372f] sm:text-[2.4rem]">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
    </header>
  );
}

function ErrorNotice({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div
      role="alert"
      className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
    >
      {error instanceof AdminDashboardError
        ? error.message
        : "We couldn’t load this admin workspace. Check your connection and try again."}
      <Button variant="outline" className="ml-3" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-[#edf0eb] px-4 py-3 text-sm text-[#68746d]">
      <span>
        Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder = "Search by name or email",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="relative block min-w-0 flex-1">
      <Search
        aria-hidden="true"
        className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="pl-10"
        aria-label={placeholder}
      />
    </label>
  );
}

function Confirmation({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  busy,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  busy: boolean;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const close = () => {
    setReason("");
    onOpenChange(false);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (busy) return;
        if (value) onOpenChange(true);
        else close();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description} This change will be recorded in the audit log.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim().length >= 3 && !busy) {
              const trimmed = reason.trim();
              setReason("");
              onSubmit(trimmed);
            }
          }}
        >
          <Field label="Reason" description="Required for the privileged audit record.">
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              minLength={3}
              maxLength={1000}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={close}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              loading={busy}
              disabled={reason.trim().length < 3}
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Detail({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium wrap-anywhere text-[#34473c]">{value}</dd>
    </div>
  );
}

type ManagerAction = {
  account: AdminUser;
  kind: "activate" | "deactivate" | "authorize" | "revoke";
};

function ManagerDetails({
  account,
  open,
  onOpenChange,
  onAction,
}: {
  account: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (kind: ManagerAction["kind"]) => void;
}) {
  const businessAuthorized = account?.business?.authorized ?? false;
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-xl gap-5 p-5 sm:p-7">
        <DrawerHeader>
          <DrawerTitle>{account?.user?.name ?? "Manager details"}</DrawerTitle>
          <DrawerDescription>
            {account?.user?.email ?? "Catering manager account and authorization details."}
          </DrawerDescription>
        </DrawerHeader>
        {account && (
          <>
            <div className="flex flex-wrap gap-2">
              <StatusBadge>{account.active ? "Active" : "Inactive"}</StatusBadge>
              <StatusBadge>
                {account.business?.authorized ? "Authorized" : "Unauthorized"}
              </StatusBadge>
            </div>
            <dl className="grid gap-4 rounded-xl bg-[#f7f8f6] p-4 sm:grid-cols-2">
              <Detail label="Business" value={account.business?.name ?? "Not provided"} />
              <div className="flex flex-wrap gap-3 text-sm font-semibold text-forest underline">
                <Link href={"/dashboard/admin/packages?managerId=" + account.id}>
                  View packages
                </Link>
                <Link href={"/dashboard/admin/bookings?managerId=" + account.id}>
                  View bookings
                </Link>
              </div>
              <Detail label="Packages" value={account.packageCount} />
              <Detail label="Bookings" value={account.bookingCount} />
              <Detail label="Member since" value={formatDate(account.createdAt)} />
              <Detail label="Phone" value={account.business?.phone ?? "—"} />
              <Detail label="Address" value={account.business?.address ?? "—"} />
            </dl>
            {account.business?.description && (
              <p className="text-sm leading-relaxed text-[#68746d]">
                {account.business.description}
              </p>
            )}
            <div className="flex flex-wrap gap-2 border-t border-[#edf0eb] pt-4">
              <Button
                variant="outline"
                onClick={() => onAction(account.active ? "deactivate" : "activate")}
              >
                {account.active ? "Deactivate manager" : "Activate manager"}
              </Button>
              {account.business && (
                <Button
                  variant={businessAuthorized ? "outline" : "default"}
                  onClick={() => onAction(businessAuthorized ? "revoke" : "authorize")}
                >
                  {businessAuthorized ? "Revoke authorization" : "Authorize business"}
                </Button>
              )}
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}

export function AdminManagers() {
  const account = useDashboardAccount();
  const cache = useQueryClient();
  const { search, setSearch, term } = useSearchTerm();
  const [active, setActive] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [action, setAction] = useState<ManagerAction | null>(null);
  const managers = useQuery({
    queryKey: ["admin-managers", account.user.id, term, active, page],
    queryFn: ({ signal }) =>
      listAdminManagers({
        search: term,
        active: active === "All" ? undefined : active === "Active",
        page,
        signal,
      }),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: ({ choice, reason }: { choice: ManagerAction; reason: string }) =>
      changeManagerAccess(choice.account, {
        reason,
        ...(choice.kind === "activate" && { active: true }),
        ...(choice.kind === "deactivate" && { active: false }),
        ...(choice.kind === "authorize" && { authorized: true }),
        ...(choice.kind === "revoke" && { authorized: false }),
      }),
    onSuccess: () => {
      toast.success("Manager access updated.");
      setAction(null);
      setSelected(null);
      void cache.invalidateQueries({ queryKey: ["admin-managers", account.user.id] });
      void cache.invalidateQueries({ queryKey: ["analytics", account.user.id] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Couldn’t update manager access."),
  });
  const actionText =
    action?.kind === "authorize"
      ? "authorize this catering business"
      : action?.kind === "revoke"
        ? "revoke this business authorization"
        : action?.kind === "activate"
          ? "activate this manager"
          : "deactivate this manager";
  return (
    <div>
      <PageHeading
        title="Catering managers"
        description="Authorize business profiles and manage manager account access. Open booking commitments must be resolved before deactivation."
      />
      <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#edf0eb] p-4 sm:p-5">
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
          <select
            aria-label="Filter manager activation"
            value={active}
            onChange={(event) => {
              setActive(event.target.value);
              setPage(1);
            }}
            className={controlStyles + " sm:w-44"}
          >
            <option>All</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </div>
        {managers.isError && (
          <div className="p-4">
            <ErrorNotice error={managers.error} retry={() => void managers.refetch()} />
          </div>
        )}
        <Table label="Catering managers" className="min-w-[58rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Manager</TableHead>
              <TableHead>Business</TableHead>
              <TableHead>Authorization</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Packages</TableHead>
              <TableHead>Bookings</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {managers.data?.data.length ? (
              managers.data.data.map((manager) => (
                <TableRow key={manager.id}>
                  <TableCell>
                    <p className="font-semibold text-[#34473c]">
                      {manager.user?.name ?? "Unavailable user"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {manager.user?.email ?? "—"}
                    </p>
                  </TableCell>
                  <TableCell>{manager.business?.name ?? "Not provided"}</TableCell>
                  <TableCell>
                    <StatusBadge>
                      {manager.business?.authorized ? "Authorized" : "Unauthorized"}
                    </StatusBadge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge>{manager.active ? "Active" : "Inactive"}</StatusBadge>
                  </TableCell>
                  <TableCell>{manager.packageCount}</TableCell>
                  <TableCell>{manager.bookingCount}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelected(manager)}>
                      Inspect
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                  {managers.isPending
                    ? "Loading managers…"
                    : "No catering managers match these filters."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {managers.data && (
          <Pagination page={page} totalPages={managers.data.meta.totalPages} onChange={setPage} />
        )}
      </section>
      <ManagerDetails
        account={selected}
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        onAction={(kind) => {
          if (!selected) return;
          setAction({ account: selected, kind });
          setSelected(null);
        }}
      />
      <Confirmation
        open={!!action}
        onOpenChange={(open) => !open && setAction(null)}
        title="Confirm manager change"
        description={`You are about to ${actionText}.`}
        submitLabel="Confirm change"
        busy={mutation.isPending}
        onSubmit={(reason) => action && mutation.mutate({ choice: action, reason })}
      />
    </div>
  );
}

type RoleForm = { account: AdminUser; role: "Manager" | "Admin" };

function RoleDialog({
  value,
  busy,
  onClose,
  onSubmit,
}: {
  value: RoleForm;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: {
    role: RoleForm["role"];
    reason: string;
    business?: { name: string; description: string; phone: string; address: string };
  }) => void;
}) {
  const [reason, setReason] = useState("");
  const [name, setName] = useState(value.account.business?.name ?? "");
  const [description, setDescription] = useState(value.account.business?.description ?? "");
  const [phone, setPhone] = useState(value.account.business?.phone ?? "");
  const [address, setAddress] = useState(value.account.business?.address ?? "");
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change customer role</DialogTitle>
          <DialogDescription>
            Promote {value.account.user?.name ?? "this customer"} to {value.role}. The account and
            role change will be audited.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (reason.trim().length < 3) return;
            onSubmit({
              role: value.role,
              reason: reason.trim(),
              ...(value.role === "Manager" && {
                business: { name, description, phone, address },
              }),
            });
          }}
        >
          {value.role === "Manager" && (
            <>
              <Field label="Business name">
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={160}
                />
              </Field>
              <Field label="Business description">
                <Textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  required
                  maxLength={3000}
                />
              </Field>
              <Field label="Business phone">
                <Input
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                  maxLength={32}
                />
              </Field>
              <Field label="Business address">
                <Input
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  required
                  maxLength={500}
                />
              </Field>
            </>
          )}
          <Field label="Reason">
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              minLength={3}
              maxLength={1000}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={busy}
              disabled={
                reason.trim().length < 3 ||
                (value.role === "Manager" &&
                  (!name.trim() || !description.trim() || !phone.trim() || !address.trim()))
              }
            >
              Confirm role change
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AdminCustomers() {
  const account = useDashboardAccount();
  const cache = useQueryClient();
  const { search, setSearch, term } = useSearchTerm();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [roleForm, setRoleForm] = useState<RoleForm | null>(null);
  const customers = useQuery({
    queryKey: ["admin-customers", account.user.id, term, page],
    queryFn: ({ signal }) => listAdminUsers({ role: "Customer", search: term, page, signal }),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: ({
      value,
      input,
    }: {
      value: RoleForm;
      input: Parameters<typeof changeAdminUserRole>[1];
    }) => changeAdminUserRole(value.account, input),
    onSuccess: () => {
      toast.success("Customer role updated.");
      setRoleForm(null);
      setSelected(null);
      void cache.invalidateQueries({ queryKey: ["admin-customers", account.user.id] });
      void cache.invalidateQueries({ queryKey: ["admin-managers", account.user.id] });
      void cache.invalidateQueries({ queryKey: ["analytics", account.user.id] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Couldn’t update the customer role."),
  });
  return (
    <div>
      <PageHeading
        title="Customers"
        description="Search customer records and promote eligible accounts to catering manager or administrator. Role changes invalidate existing access tokens."
      />
      <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#edf0eb] p-4 sm:p-5">
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
          <span className="text-xs text-muted-foreground">
            Search matches account name or email
          </span>
        </div>
        {customers.isError && (
          <div className="p-4">
            <ErrorNotice error={customers.error} retry={() => void customers.refetch()} />
          </div>
        )}
        <Table label="Customer accounts" className="min-w-[46rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Account status</TableHead>
              <TableHead>Member since</TableHead>
              <TableHead>Bookings</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.data?.data.length ? (
              customers.data.data.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <p className="font-semibold text-[#34473c]">
                      {customer.user?.name ?? "Unavailable user"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {customer.user?.email ?? "—"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge>{customer.active ? "Active" : "Inactive"}</StatusBadge>
                  </TableCell>
                  <TableCell>{formatDate(customer.createdAt)}</TableCell>
                  <TableCell>{customer.bookingCount}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelected(customer)}>
                      Inspect
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-28 text-center text-muted-foreground">
                  {customers.isPending
                    ? "Loading customers…"
                    : "No customer accounts match this search."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {customers.data && (
          <Pagination page={page} totalPages={customers.data.meta.totalPages} onChange={setPage} />
        )}
      </section>
      <Drawer open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DrawerContent className="max-w-xl gap-5 p-5 sm:p-7">
          <DrawerHeader>
            <DrawerTitle>{selected?.user?.name ?? "Customer details"}</DrawerTitle>
            <DrawerDescription>{selected?.user?.email}</DrawerDescription>
          </DrawerHeader>
          {selected && (
            <>
              <div className="flex flex-wrap gap-2">
                <StatusBadge>{selected.role}</StatusBadge>
                <StatusBadge>{selected.active ? "Active" : "Inactive"}</StatusBadge>
              </div>
              <dl className="grid gap-4 rounded-xl bg-[#f7f8f6] p-4 sm:grid-cols-2">
                <Detail label="Member since" value={formatDate(selected.createdAt)} />
                <Detail label="Bookings" value={selected.bookingCount} />
                <Detail label="Profile ID" value={selected.id} />
                <Detail label="Email" value={selected.user?.email ?? "Unavailable"} />
              </dl>
              <div className="flex flex-wrap gap-2 border-t border-[#edf0eb] pt-4">
                <Button
                  disabled={!selected.active || mutation.isPending}
                  onClick={() => {
                    setRoleForm({ account: selected, role: "Manager" });
                    setSelected(null);
                  }}
                >
                  Promote to manager
                </Button>
                <Button
                  variant="outline"
                  disabled={!selected.active || mutation.isPending}
                  onClick={() => {
                    setRoleForm({ account: selected, role: "Admin" });
                    setSelected(null);
                  }}
                >
                  Promote to admin
                </Button>
              </div>
            </>
          )}
        </DrawerContent>
      </Drawer>
      {roleForm && (
        <RoleDialog
          value={roleForm}
          busy={mutation.isPending}
          onClose={() => setRoleForm(null)}
          onSubmit={(input) => mutation.mutate({ value: roleForm, input })}
        />
      )}
    </div>
  );
}

type PackageAction = {
  offer: AdminPackage;
  kind: "visibility" | "block" | "allow" | "archive" | "feature";
};

export function AdminPackages({ initialManager = "" }: { initialManager?: string } = {}) {
  const account = useDashboardAccount();
  const cache = useQueryClient();
  const { search, setSearch, term } = useSearchTerm();
  const [managerId, setManagerId] = useState(initialManager);
  const [visibility, setVisibility] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminPackage | null>(null);
  const [action, setAction] = useState<PackageAction | null>(null);
  const packages = useQuery({
    queryKey: ["admin-packages", account.user.id, term, managerId, visibility, page],
    queryFn: ({ signal }) =>
      listAdminPackages({
        search: term,
        managerId: managerId.trim() || undefined,
        visibility: visibility === "All" ? undefined : (visibility as AdminPackage["visibility"]),
        page,
        signal,
      }),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: ({ choice, reason }: { choice: PackageAction; reason: string }) => {
      const { offer, kind } = choice;
      return moderateAdminPackage(offer, {
        reason,
        ...(kind === "visibility" && {
          visibility: offer.visibility === "Public" ? ("Hidden" as const) : ("Public" as const),
        }),
        ...(kind === "block" && { moderation: "Blocked" as const, visibility: "Hidden" as const }),
        ...(kind === "allow" && { moderation: "Allowed" as const }),
        ...(kind === "feature" && { featured: !offer.featured }),
        ...(kind === "archive" && { archived: true as const }),
      });
    },
    onSuccess: () => {
      toast.success(action?.kind === "archive" ? "Package archived." : "Package moderation saved.");
      setAction(null);
      setSelected(null);
      void cache.invalidateQueries({ queryKey: ["admin-packages", account.user.id] });
      void cache.invalidateQueries({ queryKey: ["analytics", account.user.id] });
      for (const key of ["admin-package", "packages", "package", "wishlist"])
        void cache.invalidateQueries({ queryKey: [key] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Couldn’t moderate this package."),
  });
  const description =
    action?.kind === "feature"
      ? action.offer.featured
        ? "Remove this package from the home page selection."
        : "Feature this package on the home page when it is public and available."
      : action?.kind === "archive"
        ? "Archive this package. Existing bookings keep their original terms."
        : action?.kind === "block"
          ? "Block this package and hide it from public search."
          : action?.kind === "allow"
            ? "Remove the moderation block. The current visibility setting is preserved."
            : `Change package visibility to ${action?.offer.visibility === "Public" ? "Hidden" : "Public"}.`;
  return (
    <div>
      <PageHeading
        title="Package moderation"
        description="Review packages across catering businesses, inspect full menu details, and control publication. Archived packages retain historical booking snapshots."
      />
      <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#edf0eb] p-4 sm:p-5">
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search package names"
          />
          <Input
            value={managerId}
            onChange={(event) => {
              setManagerId(event.target.value);
              setPage(1);
            }}
            placeholder="Manager ID"
            aria-label="Filter packages by manager"
            className="sm:max-w-64"
          />
          <select
            aria-label="Filter package visibility"
            value={visibility}
            onChange={(event) => {
              setVisibility(event.target.value);
              setPage(1);
            }}
            className={controlStyles + " sm:w-44"}
          >
            <option>All</option>
            <option>Public</option>
            <option>Hidden</option>
          </select>
        </div>
        {packages.isError && (
          <div className="p-4">
            <ErrorNotice error={packages.error} retry={() => void packages.refetch()} />
          </div>
        )}
        <Table label="Catering packages" className="min-w-[58rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Package</TableHead>
              <TableHead>Manager</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Visibility</TableHead>
              <TableHead>Moderation</TableHead>
              <TableHead>Menu</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {packages.data?.data.length ? (
              packages.data.data.map((offer) => (
                <TableRow key={offer.id}>
                  <TableCell>
                    <p className="font-semibold text-[#34473c]">{offer.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {offer.minGuests}+ guests · {offer.available ? "Available" : "Paused"}
                    </p>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{offer.managerId}</TableCell>
                  <TableCell>{formatMinor(offer.unitPriceMinor)}</TableCell>
                  <TableCell>
                    <StatusBadge>{offer.visibility}</StatusBadge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge>{offer.moderation}</StatusBadge>
                  </TableCell>
                  <TableCell>{offer.menu.length} items</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelected(offer)}>
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                  {packages.isPending ? "Loading packages…" : "No packages match these filters."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {packages.data && (
          <Pagination page={page} totalPages={packages.data.meta.totalPages} onChange={setPage} />
        )}
      </section>
      <Drawer open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DrawerContent className="max-w-xl gap-5 p-5 sm:p-7">
          <DrawerHeader>
            <DrawerTitle>{selected?.name ?? "Package details"}</DrawerTitle>
            <DrawerDescription>
              Inspect package and menu details before moderating visibility.
            </DrawerDescription>
          </DrawerHeader>
          {selected && (
            <PackageDrawerBody
              offer={selected}
              onAction={(kind, offer) => {
                setAction({ offer, kind });
                setSelected(null);
              }}
            />
          )}
        </DrawerContent>
      </Drawer>
      <Confirmation
        open={!!action}
        onOpenChange={(open) => !open && setAction(null)}
        title="Confirm package moderation"
        description={description}
        submitLabel={action?.kind === "archive" ? "Archive package" : "Save moderation"}
        busy={mutation.isPending}
        onSubmit={(reason) => action && mutation.mutate({ choice: action, reason })}
      />
    </div>
  );
}

function CorrectPackage({ item }: { item: AdminPackage }) {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const correction = useMutation({
    mutationFn: (form: FormData) => {
      const field = (name: string) => String(form.get(name) ?? "").trim();
      return moderateAdminPackage(item, {
        reason: field("reason"),
        correction: {
          name: field("name"),
          description: field("description"),
          additionalInfo: field("additionalInfo"),
          menu: item.menu.map((dish, index) => ({
            itemId: dish.itemId ?? dish.id ?? "",
            name: field("dish" + index),
            description: field("description" + index),
            foodCategory: field("category" + index),
          })),
        },
      });
    },
    onSuccess: () => {
      for (const key of ["admin-package", "admin-packages", "packages", "package", "wishlist"])
        void cache.invalidateQueries({ queryKey: [key] });
      toast.success("Catalogue text updated.");
      setOpen(false);
    },
  });
  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="rounded-xl border p-4"
    >
      <summary className="cursor-pointer font-semibold text-forest">
        Correct listing and menu
      </summary>
      {open && (
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            correction.mutate(new FormData(event.currentTarget));
          }}
        >
          <p className="text-sm text-muted-foreground">
            Changes apply to future bookings. Rates, photos and previous bookings stay unchanged.
          </p>
          <Field label="Package name">
            <Input name="name" defaultValue={item.name} required maxLength={160} />
          </Field>
          <Field label="Package description">
            <Textarea
              name="description"
              defaultValue={item.description}
              required
              maxLength={3000}
            />
          </Field>
          <Field label="Additional information">
            <Textarea name="additionalInfo" defaultValue={item.additionalInfo} maxLength={2000} />
          </Field>
          {item.menu.map((dish, index) => (
            <fieldset key={dish.itemId ?? index} className="space-y-3 border-t py-3">
              <legend className="font-semibold">Menu item {index + 1}</legend>
              <Field label="Dish name">
                <Input name={"dish" + index} defaultValue={dish.name} required maxLength={160} />
              </Field>
              <Field label="Food category">
                <Input
                  name={"category" + index}
                  defaultValue={dish.foodCategory}
                  required
                  maxLength={80}
                />
              </Field>
              <Field label="Description">
                <Textarea
                  name={"description" + index}
                  defaultValue={dish.description}
                  required
                  maxLength={500}
                />
              </Field>
            </fieldset>
          ))}
          <Field label="Reason for correction">
            <Textarea name="reason" required minLength={3} maxLength={1000} />
          </Field>
          {correction.isError && (
            <p role="alert" className="text-sm text-rose-800">
              {correction.error.message}
            </p>
          )}
          <Button type="submit" loading={correction.isPending}>
            Save corrections
          </Button>
        </form>
      )}
    </details>
  );
}

function PackageDrawerBody({
  offer,
  onAction,
}: {
  offer: AdminPackage;
  onAction: (kind: PackageAction["kind"], item: AdminPackage) => void;
}) {
  const account = useDashboardAccount();
  const detail = useQuery({
    queryKey: ["admin-package", account.user.id, offer.id],
    queryFn: ({ signal }) => getAdminPackage(offer.id, signal),
    retry: false,
  });
  const item = detail.data ?? offer;
  return (
    <>
      {detail.isError && (
        <div role="alert" className="text-sm text-rose-700">
          Couldn’t load full package details.
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <StatusBadge>{item.visibility}</StatusBadge>
        <StatusBadge>{item.moderation}</StatusBadge>
        {item.archivedAt && <StatusBadge>Archived</StatusBadge>}
      </div>
      <dl className="grid gap-4 rounded-xl bg-[#f7f8f6] p-4 sm:grid-cols-2">
        <Detail label="Rate" value={formatMinor(item.unitPriceMinor)} />
        <Detail label="Minimum guests" value={item.minGuests} />
        <Detail label="Manager ID" value={item.managerId} />
        <Detail label="Category ID" value={item.categoryId} />
        <Detail label="Availability" value={item.available ? "Available" : "Paused"} />
        <Detail label="Featured" value={item.featured ? "Yes" : "No"} />
      </dl>
      {item.description && (
        <p className="text-sm leading-relaxed text-[#68746d]">{item.description}</p>
      )}
      <section>
        <h3 className="font-heading font-semibold text-[#34473c]">Menu ({item.menu.length})</h3>
        <ul className="mt-2 divide-y rounded-xl border border-[#edf0eb] px-4">
          {item.menu.map((dish, index) => (
            <li key={dish.itemId ?? dish.id ?? index} className="py-3">
              <p className="text-sm font-semibold">{dish.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{dish.foodCategory}</p>
              <p className="mt-1 text-sm text-[#68746d]">{dish.description}</p>
            </li>
          ))}
        </ul>
      </section>
      {!item.archivedAt && <CorrectPackage key={item.version} item={item} />}
      {!item.archivedAt && (
        <div className="flex flex-wrap gap-2 border-t border-[#edf0eb] pt-4">
          <Button variant="outline" onClick={() => onAction("feature", item)}>
            {item.featured ? "Remove feature" : "Feature on home"}
          </Button>
          <Button
            variant="outline"
            disabled={item.moderation === "Blocked"}
            onClick={() => onAction("visibility", item)}
          >
            {item.visibility === "Public" ? (
              <>
                <EyeOff aria-hidden="true" /> Hide listing
              </>
            ) : (
              <>
                <Eye aria-hidden="true" /> Publish listing
              </>
            )}
          </Button>
          <Button
            variant={item.moderation === "Blocked" ? "outline" : "destructive"}
            onClick={() => onAction(item.moderation === "Blocked" ? "allow" : "block", item)}
          >
            {item.moderation === "Blocked" ? "Allow package" : "Block package"}
          </Button>
          <Button
            variant="ghost"
            className="text-rose-700"
            onClick={() => onAction("archive", item)}
          >
            Archive
          </Button>
        </div>
      )}
    </>
  );
}

export function AdminBookings({
  initialManager = "",
  outstanding = false,
}: { initialManager?: string; outstanding?: boolean } = {}) {
  const [awaitingPayment, setAwaiting] = useState(outstanding);
  const account = useDashboardAccount();
  const { search, setSearch, term } = useSearchTerm();
  const [managerId, setManagerId] = useState(initialManager);
  const [eventDate, setEventDate] = useState("");
  const [bookingStatus, setBookingStatus] = useState("All");
  const [paymentStatus, setPaymentStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminBooking | null>(null);
  const bookings = useQuery({
    queryKey: [
      "admin-bookings",
      account.user.id,
      awaitingPayment,
      term,
      managerId,
      eventDate,
      bookingStatus,
      paymentStatus,
      page,
    ],
    queryFn: ({ signal }) =>
      listAdminBookings({
        awaitingPayment,
        search: term,
        managerId: managerId.trim() || undefined,
        eventDate: eventDate || undefined,
        bookingStatus: bookingStatus === "All" ? undefined : bookingStatus,
        paymentStatus: paymentStatus === "All" ? undefined : paymentStatus,
        page,
        signal,
      }),
    retry: false,
  });
  return (
    <div>
      <PageHeading
        title="Booking oversight"
        description="Search by customer, filter by manager, event date and status, and inspect original terms. Report investigation never changes booking or payment state."
      />
      <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
        <div className="grid gap-3 border-b border-[#edf0eb] p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-5">
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search customer name"
          />
          <Input
            value={managerId}
            onChange={(event) => {
              setManagerId(event.target.value);
              setPage(1);
            }}
            placeholder="Manager ID"
            aria-label="Filter by manager ID"
          />
          <Input
            type="date"
            value={eventDate}
            onChange={(event) => {
              setEventDate(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by event date"
          />
          <select
            disabled={awaitingPayment}
            aria-label="Filter booking status"
            value={bookingStatus}
            onChange={(event) => {
              setBookingStatus(event.target.value);
              setPage(1);
            }}
            className={controlStyles}
          >
            <option>All</option>
            {[
              "Pending",
              "Confirmed",
              "Preparation",
              "In Progress",
              "Completed",
              "Rejected",
              "Cancelled",
            ].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
          <select
            disabled={awaitingPayment}
            aria-label="Filter payment status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value);
              setPage(1);
            }}
            className={controlStyles}
          >
            <option>All</option>
            {["Pending", "Paid", "Failed", "Refunded"].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
            <input
              type="checkbox"
              className="size-4 accent-forest"
              checked={awaitingPayment}
              onChange={(event) => {
                setAwaiting(event.target.checked);
                setBookingStatus("All");
                setPaymentStatus("All");
                setPage(1);
              }}
            />
            Completed with balance due
          </label>
        </div>
        {bookings.isError && (
          <div className="p-4">
            <ErrorNotice error={bookings.error} retry={() => void bookings.refetch()} />
          </div>
        )}
        <Table label="Platform bookings" className="min-w-[60rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Booking</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Manager</TableHead>
              <TableHead>Event date</TableHead>
              <TableHead>Booking status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.data?.data.length ? (
              bookings.data.data.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell>
                    <p className="font-semibold">{booking.reference}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{booking.snapshot.name}</p>
                  </TableCell>
                  <TableCell>{booking.customerName}</TableCell>
                  <TableCell className="font-mono text-xs">{booking.managerId}</TableCell>
                  <TableCell>{formatDate(booking.eventDate)}</TableCell>
                  <TableCell>
                    <StatusBadge>{booking.bookingStatus}</StatusBadge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge>{booking.paymentStatus}</StatusBadge>
                  </TableCell>
                  <TableCell>{formatMinor(booking.snapshot.totalMinor)}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => setSelected(booking)}>
                      Inspect
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-28 text-center text-muted-foreground">
                  {bookings.isPending ? "Loading bookings…" : "No bookings match these filters."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {bookings.data && (
          <Pagination page={page} totalPages={bookings.data.meta.totalPages} onChange={setPage} />
        )}
      </section>
      <BookingDetailDrawer
        booking={selected}
        onClose={() => setSelected(null)}
        cacheKey={["admin-bookings", account.user.id]}
      />
    </div>
  );
}

function BookingDetailDrawer({
  booking,
  onClose,
  cacheKey,
}: {
  booking: AdminBooking | null;
  onClose: () => void;
  cacheKey: readonly unknown[];
}) {
  const cache = useQueryClient();
  const account = useDashboardAccount();
  const [issueType, setIssueType] = useState<AdminIssue["type"]>("Customer report");
  const [reason, setReason] = useState("");
  const [issueStatus, setIssueStatus] = useState<AdminIssue["status"]>("Open");
  const [notes, setNotes] = useState("");
  const [resolution, setResolution] = useState("");
  const [selectedIssue, setSelectedIssue] = useState<AdminIssue | null>(null);
  const issues = useQuery({
    queryKey: ["admin-booking-issues", account.user.id, booking?.id],
    queryFn: ({ signal }) => listAdminIssues({ bookingId: booking!.id, signal }),
    enabled: !!booking,
    retry: false,
  });
  const create = useMutation({
    mutationFn: () => createAdminIssue(booking!.id, { type: issueType, reason: reason.trim() }),
    onSuccess: () => {
      setReason("");
      toast.success("Booking issue recorded.");
      void cache.invalidateQueries({
        queryKey: ["admin-booking-issues", account.user.id, booking?.id],
      });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Couldn’t record the issue."),
  });
  const update = useMutation({
    mutationFn: () =>
      updateAdminIssue(selectedIssue!, {
        status: issueStatus,
        notes: notes.trim(),
        ...(issueStatus === "Resolved" ? { resolution: resolution.trim() } : { resolution: null }),
      }),
    onSuccess: () => {
      setSelectedIssue(null);
      toast.success("Issue disposition saved.");
      void cache.invalidateQueries({
        queryKey: ["admin-booking-issues", account.user.id, booking?.id],
      });
      void cache.invalidateQueries({ queryKey: cacheKey });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Couldn’t update the issue."),
  });
  return (
    <Drawer open={!!booking} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="max-w-2xl gap-5 p-5 sm:p-7">
        <DrawerHeader>
          <DrawerTitle>{booking?.snapshot.name ?? "Booking details"}</DrawerTitle>
          <DrawerDescription>
            {booking
              ? `${booking.reference} · ${booking.customerName} · ${formatDate(booking.eventDate)}`
              : "Inspect booking and issue history."}
          </DrawerDescription>
        </DrawerHeader>
        {booking && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <StatusBadge>{booking.bookingStatus}</StatusBadge>
                <StatusBadge>{booking.paymentStatus}</StatusBadge>
              </div>
              <strong>{formatMinor(booking.snapshot.totalMinor)}</strong>
            </div>
            {booking.reconciliationRequired && (
              <p className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle aria-hidden="true" className="size-4" />
                Payment reconciliation is required; this dashboard cannot settle or change payment
                state.
              </p>
            )}
            <dl className="grid gap-4 rounded-xl bg-[#f7f8f6] p-4 sm:grid-cols-2">
              <Detail label="Customer" value={booking.customerName} />
              <Detail label="Customer ID" value={booking.customerId} />
              <Detail label="Manager ID" value={booking.managerId} />
              <Detail label="Event type" value={booking.eventType} />
              <Detail label="Date" value={formatDate(booking.eventDate)} />
              <Detail label="Guests" value={booking.guestCount} />
              <Detail label="Venue" value={booking.venue} />
              <Detail label="Contact" value={booking.contact} />
              <Detail label="Package" value={booking.snapshot.name} />
              <Detail label="Rate per guest" value={formatMinor(booking.snapshot.unitPriceMinor)} />
              <Detail label="Business" value={booking.snapshot.businessName} />
              <Detail label="Payment status" value={booking.paymentStatus} />
            </dl>
            {booking.specialRequirements && (
              <section>
                <h3 className="font-semibold text-[#34473c]">Special requirements</h3>
                <p className="mt-1 text-sm whitespace-pre-wrap text-[#68746d]">
                  {booking.specialRequirements}
                </p>
              </section>
            )}
            <section>
              <h3 className="font-heading font-semibold text-[#34473c]">Original menu</h3>
              <ul className="mt-2 divide-y rounded-xl border border-[#edf0eb] px-4">
                {booking.snapshot.menu.map((dish) => (
                  <li key={dish.id} className="py-3">
                    <p className="text-sm font-semibold">{dish.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{dish.foodCategory}</p>
                    <p className="mt-1 text-sm text-[#68746d]">{dish.description}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section className="border-t border-[#edf0eb] pt-4">
              <h3 className="font-heading font-semibold text-[#34473c]">
                Reported issues and investigations
              </h3>
              {issues.isError && (
                <p role="alert" className="mt-2 text-sm text-rose-700">
                  Couldn’t load the issue history.
                </p>
              )}
              <ul className="mt-2 space-y-3">
                {issues.data?.data.map((issue) => (
                  <li key={issue.id} className="rounded-xl border border-[#edf0eb] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{issue.type}</p>
                      <StatusBadge>{issue.status}</StatusBadge>
                    </div>
                    <p className="mt-2 text-sm whitespace-pre-wrap text-[#68746d]">
                      {issue.reason}
                    </p>
                    {issue.resolution && (
                      <p className="mt-2 text-sm">
                        <strong>Resolution:</strong> {issue.resolution}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">
                      {issue.history.length} audit trail entries · Updated{" "}
                      {formatDate(issue.updatedAt)}
                    </p>
                    {!["Resolved", "Dismissed"].includes(issue.status) && (
                      <Button
                        className="mt-3"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedIssue(issue);
                          setIssueStatus(issue.status);
                          setNotes(issue.notes);
                          setResolution(issue.resolution ?? "");
                        }}
                      >
                        Update disposition
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {issues.data?.data.length === 0 && (
                <p className="mt-2 text-sm text-muted-foreground">
                  No reported issues are recorded for this booking.
                </p>
              )}
              <form
                className="mt-4 grid gap-3 rounded-xl bg-[#f7f8f6] p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (reason.trim().length >= 3) create.mutate();
                }}
              >
                <p className="text-sm font-semibold text-[#34473c]">Open an investigation</p>
                <select
                  aria-label="Issue type"
                  className={controlStyles}
                  value={issueType}
                  onChange={(event) => setIssueType(event.target.value as AdminIssue["type"])}
                >
                  <option>Customer report</option>
                  <option>Suspicious activity</option>
                </select>
                <Textarea
                  aria-label="Issue reason"
                  placeholder="Reason for opening the case"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  minLength={3}
                  maxLength={1000}
                  required
                />
                <Button
                  type="submit"
                  loading={create.isPending}
                  disabled={reason.trim().length < 3}
                >
                  Record issue
                </Button>
              </form>
            </section>
          </>
        )}
        <Dialog open={!!selectedIssue} onOpenChange={(open) => !open && setSelectedIssue(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update issue disposition</DialogTitle>
              <DialogDescription>
                Record a reasoned status change. The booking and payment states are not changed.
              </DialogDescription>
            </DialogHeader>
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                update.mutate();
              }}
            >
              <Field label="Disposition">
                <select
                  className={controlStyles}
                  value={issueStatus}
                  onChange={(event) => setIssueStatus(event.target.value as AdminIssue["status"])}
                >
                  <option>Open</option>
                  <option>Investigating</option>
                  <option>Resolved</option>
                  <option>Dismissed</option>
                </select>
              </Field>
              <Field label="Case notes">
                <Textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  maxLength={2000}
                />
              </Field>
              {issueStatus === "Resolved" && (
                <Field label="Resolution">
                  <Textarea
                    value={resolution}
                    onChange={(event) => setResolution(event.target.value)}
                    required
                    minLength={3}
                    maxLength={1000}
                  />
                </Field>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setSelectedIssue(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={update.isPending}
                  disabled={issueStatus === "Resolved" && resolution.trim().length < 3}
                >
                  Save disposition
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </DrawerContent>
    </Drawer>
  );
}

export function AdminTransactions() {
  const account = useDashboardAccount();
  const { search, setSearch, term } = useSearchTerm();
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminTransaction | null>(null);
  const summary = useQuery({
    queryKey: ["admin-payment-summary", account.user.id],
    queryFn: ({ signal }) => getAdminPaymentSummary(signal),
    retry: false,
  });
  const transactions = useQuery({
    queryKey: ["admin-transactions", account.user.id, term, status, page],
    queryFn: ({ signal }) =>
      listAdminTransactions({
        search: term,
        status: status === "All" ? undefined : status,
        page,
        signal,
      }),
    retry: false,
  });
  const retry = () => {
    void summary.refetch();
    void transactions.refetch();
  };
  return (
    <div className="space-y-6">
      <PageHeading
        title="Transaction monitoring"
        description="Monitor payment attempts and server-verified settlements. Transaction state is read-only here; only the payment verification service can record Paid or Refunded."
      />
      <Link
        href="/dashboard/admin/bookings?awaiting=true"
        className="inline-block font-semibold text-forest underline"
      >
        View completed bookings with a balance due
      </Link>
      {(summary.isError || transactions.isError) && (
        <ErrorNotice error={summary.error ?? transactions.error} retry={retry} />
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summary.data ? (
          <>
            <MetricCard
              label="Gross received"
              value={summary.data.grossReceivedMinor}
              note="Verified settlements before refunds"
              icon={CircleDollarSign}
            />
            <MetricCard
              label="Verified settlements"
              value={summary.data.successfulCount}
              note="Confirmed by payment verification"
              icon={CheckCircle2}
            />
            <MetricCard
              label="Outstanding balances"
              value={summary.data.outstandingMinor}
              note={`${summary.data.outstandingCount} completed bookings`}
              icon={CreditCard}
            />
          </>
        ) : (
          ["Gross received", "Verified settlements", "Outstanding balances"].map((label) => (
            <article key={label} className="rounded-2xl border border-[#e7e9e4] bg-white p-5">
              <p className="text-sm font-medium text-[#68746d]">{label}</p>
              <Skeleton className="mt-4 h-9 w-36" />
            </article>
          ))
        )}
      </div>
      <section className="overflow-hidden rounded-2xl border border-[#e7e9e4] bg-white shadow-[0_8px_30px_-20px_rgba(27,52,43,0.2)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#edf0eb] p-4 sm:p-5">
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search transaction or provider reference"
          />
          <select
            aria-label="Filter transaction status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className={controlStyles + " sm:w-44"}
          >
            <option>All</option>
            {["Pending", "Paid", "Failed", "Refunded"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <Table label="Platform transactions" className="min-w-[62rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Transaction</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Manager / business</TableHead>
              <TableHead>Package</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Details</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.data?.data.length ? (
              transactions.data.data.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>
                    <p className="font-mono text-xs font-semibold">
                      {transaction.merchantTransactionId ?? transaction.reference}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {transaction.bookingReference ?? "Booking"} ·{" "}
                      {transaction.providerReference ?? "No provider reference"}
                    </p>
                  </TableCell>
                  <TableCell>{transaction.customerName ?? "—"}</TableCell>
                  <TableCell>{transaction.managerName ?? "—"}</TableCell>
                  <TableCell>{transaction.packageName ?? "—"}</TableCell>
                  <TableCell>{formatMinor(transaction.amountMinor)}</TableCell>
                  <TableCell>{transaction.method ?? "—"}</TableCell>
                  <TableCell>{formatDate(transaction.createdAt)}</TableCell>
                  <TableCell>
                    <StatusBadge>{transaction.status}</StatusBadge>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => setSelected(transaction)}>
                      Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={9} className="h-28 text-center text-muted-foreground">
                  {transactions.isPending
                    ? "Loading transactions…"
                    : "No transaction attempts match these filters."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {transactions.data && (
          <Pagination
            page={page}
            totalPages={transactions.data.meta.totalPages}
            onChange={setPage}
          />
        )}
      </section>
      <Drawer open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DrawerContent className="max-w-xl gap-5 p-5 sm:p-7">
          <DrawerHeader>
            <DrawerTitle>Transaction details</DrawerTitle>
            <DrawerDescription>
              {selected?.merchantTransactionId ?? selected?.reference}
            </DrawerDescription>
          </DrawerHeader>
          {selected && (
            <>
              <StatusBadge>{selected.status}</StatusBadge>
              <dl className="grid gap-4 rounded-xl bg-[#f7f8f6] p-4 sm:grid-cols-2">
                <Detail label="Amount" value={formatMinor(selected.amountMinor)} />
                <Detail label="Currency" value={selected.currency} />
                <Detail
                  label="Booking reference"
                  value={selected.bookingReference ?? selected.bookingId}
                />
                <Detail label="Customer" value={selected.customerName ?? "—"} />
                <Detail label="Manager / business" value={selected.managerName ?? "—"} />
                <Detail label="Package" value={selected.packageName ?? "—"} />
                <Detail label="Method" value={selected.method ?? "Not provided"} />
                <Detail
                  label="Provider reference"
                  value={selected.providerReference ?? "Not verified"}
                />
                <Detail label="Created" value={formatDate(selected.createdAt)} />
                <Detail label="Verified at" value={formatDate(selected.verifiedAt)} />
                <Detail label="Refunded at" value={formatDate(selected.refundedAt)} />
              </dl>
              <p className="rounded-xl border border-[#e7e9e4] p-4 text-sm text-[#68746d]">
                Payment status is read-only. This dashboard cannot mark a payment as paid, refunded,
                or failed.
              </p>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
