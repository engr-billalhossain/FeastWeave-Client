import { useEffect, useRef, useState } from "react";
import {
  Check,
  GalleryHorizontalEnd,
  LayoutGrid,
  ListFilter,
  PanelRightOpen,
  PanelsTopLeft,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import {
  Badges,
  BookingDialog,
  Bookings,
  Buttons,
  defaults,
  EventFields,
  Loading,
  MenuDrawer,
  Package,
} from "./examples";
import { Specimen } from "./specimen";

const groups = ["All components", "Actions", "Forms", "Data display", "Feedback", "Overlays"];
const all = "All components";

export function Gallery() {
  const [group, setGroup] = useState(all);
  const [search, setSearch] = useState("");
  const [details, setDetails] = useState(defaults);
  const [saved, setSaved] = useState(false);
  const [showEmpty, setShowEmpty] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const toggle = () => setSaved((value) => !value);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        document.querySelector('[role="dialog"], [role="listbox"]') ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input, textarea, select, [contenteditable]"))
      )
        return;
      event.preventDefault();
      input.current?.focus();
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  function reset() {
    setSaved(false);
    setDetails(defaults);
    setShowEmpty(true);
    toast.success("Preview reset.");
  }

  const entries = [
    {
      title: "Buttons",
      group: "Actions",
      keywords: "button primary secondary disabled loading outline icon favorite",
      example: <Buttons details={details} reset={reset} saved={saved} toggle={toggle} />,
      code: `import { Button } from "@/components/ui/button";

export function Actions() {
  return (
    <div className="grid gap-3">
      <Button type="submit">Book now</Button>
      <Button variant="secondary">View menu</Button>
      <Button variant="outline">Save to favorites</Button>
      <Button variant="ghost">Reset</Button>
      <Button variant="destructive">Remove</Button>
      <Button loading>Loading</Button>
    </div>
  );
}`,
    },
    {
      title: "Form fields",
      group: "Forms",
      keywords:
        "inputs name guest quantity number stepper label select dropdown checkbox textarea validation",
      example: <EventFields details={details} onChange={setDetails} />,
      code: `import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function EventForm() {
  return (
    <form className="grid gap-4">
      <Field label="Event name" description="Up to 60 characters.">
        <Input name="event" required maxLength={60} />
      </Field>
      <Field label="Event type">
        <Select name="type" placeholder="Select event type"
          options={[{value: "wedding", label: "Wedding"}]} />
      </Field>
      <Field label="Special requests">
        <Textarea name="notes" />
      </Field>
    </form>
  );
}`,
    },
    {
      title: "Package card",
      group: "Data display",
      keywords: "cards catering food menu image media price favorite",
      example: <Package saved={saved} toggle={toggle} />,
      code: `import { Card, CardHeader, CardTitle,
  CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function PackageCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Royal Wedding Feast</CardTitle>
        <CardDescription>BDT 850 per guest</CardDescription>
      </CardHeader>
      <CardFooter className="pt-4">
        <Button variant="outline">View menu</Button>
      </CardFooter>
    </Card>
  );
}`,
    },
    {
      title: "Badges",
      group: "Data display",
      keywords: "status tag chip pills pending confirmed completed cancelled payment",
      example: <Badges />,
      code: `import { CircleCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Status() {
  return (
    <Badge variant="success">
      <CircleCheck aria-hidden="true" /> Completed
    </Badge>
  );
}`,
    },
    {
      title: "Dialogs & drawers",
      group: "Overlays",
      keywords: "modal overlay popup sheet panel sidebar",
      example: (
        <div className="grid gap-3">
          <BookingDialog details={details}>
            <Button>
              <PanelsTopLeft aria-hidden="true" />
              Open dialog
            </Button>
          </BookingDialog>
          <MenuDrawer>
            <Button variant="outline">
              <PanelRightOpen aria-hidden="true" />
              Open drawer
            </Button>
          </MenuDrawer>
        </div>
      ),
      code: `import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription,
  DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription,
  DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

export function Overlays() {
  return (
    <>
      <Dialog>
        <DialogTrigger asChild><Button>Preview</Button></DialogTrigger>
        <DialogContent>
          <DialogTitle>Booking preview</DialogTitle>
          <DialogDescription>50 guests</DialogDescription>
        </DialogContent>
      </Dialog>
      <Drawer>
        <DrawerTrigger asChild><Button>Menu</Button></DrawerTrigger>
        <DrawerContent side="right">
          <DrawerTitle>Menu</DrawerTitle>
          <DrawerDescription>Four courses</DrawerDescription>
        </DrawerContent>
      </Drawer>
    </>
  );
}`,
    },
    {
      title: "Empty state",
      group: "Feedback",
      keywords: "no results empty states fallback",
      example: showEmpty ? (
        <EmptyState
          className="py-0"
          icon={GalleryHorizontalEnd}
          title="No menus yet"
          description="Create your first menu to get started."
        >
          <Button variant="outline" size="sm" onClick={() => setShowEmpty(false)}>
            Add sample menu
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 text-center">
          <h3 role="status" className="editorial text-2xl">
            Royal Wedding Feast
          </h3>
          <Button variant="outline" onClick={() => setShowEmpty(true)}>
            Remove sample
          </Button>
        </div>
      ),
      code: `import { GalleryHorizontalEnd } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

export function NoMenus() {
  return <EmptyState icon={GalleryHorizontalEnd}
    title="No menus yet"
    description="Create your first menu to get started." />;
}`,
    },
    {
      title: "Booking table",
      group: "Data display",
      keywords: "table rows columns data tables payment",
      wide: true,
      example: <Bookings />,
      code: `import { Table, TableHeader, TableBody, TableRow,
  TableHead, TableCell } from "@/components/ui/table";

export function Bookings() {
  return (
    <Table label="Upcoming bookings">
      <TableHeader>
        <TableRow><TableHead>Event</TableHead></TableRow>
      </TableHeader>
      <TableBody>
        <TableRow><TableCell>Garden wedding</TableCell></TableRow>
      </TableBody>
    </Table>
  );
}`,
    },
    {
      title: "Skeletons",
      group: "Feedback",
      keywords: "loading placeholder shimmer",
      example: <Loading />,
      code: `import { Skeleton } from "@/components/ui/skeleton";

export function Pending() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading package</span>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-5 w-3/4" />
    </div>
  );
}`,
    },
  ];

  const query = search.trim().toLowerCase();
  const visible = entries.filter(
    (entry) =>
      (group === all || entry.group === group) &&
      [entry.title, entry.group, entry.keywords].join(" ").toLowerCase().includes(query),
  );
  return (
    <>
      <div className="mb-6 flex flex-col-reverse gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter by component family"
          className="hidden flex-wrap items-center gap-1 sm:flex xl:gap-2"
        >
          {groups.map((name) => (
            <Button
              key={name}
              variant={name === group ? "default" : "ghost"}
              aria-pressed={name === group}
              className={cn(
                "rounded-full px-3.5 font-medium xl:px-4",
                name !== group && "text-muted-foreground hover:text-primary",
              )}
              onClick={() => setGroup(name)}
            >
              {name === all && <LayoutGrid className="size-4" aria-hidden="true" />}
              {name}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2 lg:w-[255px] xl:w-[288px]">
          <div className="relative flex w-full min-w-0 items-center">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 size-[18px] text-muted-foreground"
            />
            <Input
              type="text"
              role="searchbox"
              id="component-search"
              aria-keyshortcuts="/"
              ref={input}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSearch("");
              }}
              placeholder="Search components"
              aria-label="Search components"
              className={cn(
                "h-11 rounded-xl pl-10 text-sm shadow-none lg:pr-11",
                search ? "pr-11" : "pr-3",
              )}
            />
            {search ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Clear search"
                className="absolute right-0"
                onClick={() => {
                  setSearch("");
                  input.current?.focus();
                }}
              >
                <X aria-hidden="true" />
              </Button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-3 hidden size-5 place-items-center rounded border bg-ivory font-sans text-xs text-muted-foreground lg:grid"
              >
                /
              </kbd>
            )}
          </div>
          <Drawer>
            <DrawerTrigger asChild>
              <Button size="icon" className="rounded-xl sm:hidden" aria-label="Filter components">
                <ListFilter aria-hidden="true" />
              </Button>
            </DrawerTrigger>
            <DrawerContent side="bottom" className="mx-auto max-w-lg">
              <DrawerHeader>
                <DrawerTitle>Filter components</DrawerTitle>
                <DrawerDescription>Choose a component family.</DrawerDescription>
              </DrawerHeader>
              <div className="grid gap-1">
                {groups.map((name) => (
                  <DrawerClose key={name} asChild>
                    <Button
                      className="justify-between"
                      variant={group === name ? "default" : "ghost"}
                      aria-pressed={group === name}
                      onClick={() => setGroup(name)}
                    >
                      {name}
                      {group === name && <Check aria-hidden="true" />}
                    </Button>
                  </DrawerClose>
                ))}
              </div>
            </DrawerContent>
          </Drawer>
        </div>
      </div>
      {group !== all && (
        <Button
          size="sm"
          variant="outline"
          aria-label={`Clear ${group} filter`}
          className="-mt-2 mb-5 rounded-full sm:hidden"
          onClick={() => {
            setGroup(all);
            input.current?.focus();
          }}
        >
          {group} <X aria-hidden="true" />
        </Button>
      )}
      <span className="sr-only" role="status">
        {visible.length} component examples
      </span>
      {visible.length ? (
        <Stagger className="grid grid-cols-1 gap-5 min-[720px]:grid-cols-2 lg:grid-cols-3 xl:gap-6">
          {visible.map(({ title, example, code, wide }) => (
            <StaggerItem key={title} className={cn("min-w-0", wide && "min-[720px]:col-span-2")}>
              <Specimen title={title} code={code}>
                {example}
              </Specimen>
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <EmptyState
          icon={SearchX}
          title="No matching components"
          description="Try another name or clear your filters."
        >
          <Button
            variant="outline"
            onClick={() => {
              setSearch("");
              setGroup(all);
              input.current?.focus();
            }}
          >
            Clear filters
          </Button>
        </EmptyState>
      )}
    </>
  );
}
