import Image from "next/image";
import { useState, type ReactElement } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChefHat,
  CircleCheck,
  CircleX,
  Clock3,
  Heart,
  Plus,
  RotateCcw,
  Star,
  UsersRound,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardTitle } from "@/components/ui/card";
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
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Field } from "@/components/ui/field";
import { NumberStepper } from "@/components/ui/number-stepper";
import { Input, Textarea } from "@/components/ui/input";
import { HoverLift } from "@/components/ui/motion";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import feast from "../_assets/feast.webp";

const title = "Royal Wedding Feast";
const eventTypes = ["Wedding", "Birthday", "Corporate dinner", "Family gathering"].map((label) => ({
  label,
  value: label,
}));
export const defaults = { name: "", type: "", guests: "100", tableware: true };
type Details = typeof defaults;

function validGuests(guests: string) {
  const n = Number(guests);
  return Number.isInteger(n) && n >= 50 && n <= 1000;
}

export function BookingDialog({ details, children }: { details: Details; children: ReactElement }) {
  const [open, setOpen] = useState(false);
  const valid = validGuests(details.guests);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Booking preview</DialogTitle>
          <DialogDescription>
            {details.name.trim() || title} · {details.type || "Wedding"}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 rounded-xl bg-secondary p-4 text-sm text-primary">
          {valid ? (
            <>
              <p>{details.guests} guests at BDT 850 each</p>
              <p>{details.tableware ? "Tableware included" : "Food only"}</p>
              <div className="flex flex-wrap justify-between gap-1 border-t border-primary/15 pt-2 font-semibold">
                <span>Estimated total</span>
                <span className="tabular-nums">
                  BDT {(Number(details.guests) * 850).toLocaleString("en-US")}
                </span>
              </div>
            </>
          ) : (
            <p role="alert">Enter 50 to 1,000 guests in Form fields before previewing.</p>
          )}
        </div>
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!valid) return;
            setOpen(false);
            toast.success("Preview confirmed. No booking was sent.");
          }}
        >
          <Field label="Special requests" description="This preview stays in your browser.">
            <Textarea placeholder="Add a note for the caterer" />
          </Field>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" disabled={!valid}>
              Confirm preview
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MenuDrawer({ children }: { children: ReactElement }) {
  return (
    <Drawer>
      <DrawerTrigger asChild>{children}</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>BDT 850 per guest · Minimum 50 guests</DrawerDescription>
        </DrawerHeader>
        <Image
          src={feast}
          sizes="400px"
          alt="Saffron chicken biryani with cucumber salad and raita"
          className="aspect-[3/2] w-full rounded-xl object-cover"
        />
        <div>
          <h3 className="mb-2 eyebrow text-gold">On the menu</h3>
          <ul className="divide-y">
            {[
              "Saffron chicken biryani",
              "Cucumber and lime salad",
              "Mint raita",
              "Cardamom firni",
            ].map((dish) => (
              <li className="flex items-center gap-3 py-4 text-sm" key={dish}>
                <Utensils aria-hidden="true" className="size-4 text-gold" />
                {dish}
              </li>
            ))}
          </ul>
        </div>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button className="w-full">Close menu</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

export function EventFields({
  details,
  onChange,
}: {
  details: Details;
  onChange: (details: Details) => void;
}) {
  const { name, type, guests, tableware } = details;
  return (
    <fieldset className="grid min-w-0 gap-4">
      <legend className="sr-only">Sample event</legend>
      <Field label="Event name">
        <Input
          placeholder="e.g. Garden wedding"
          value={name}
          maxLength={60}
          onChange={(e) => onChange({ ...details, name: e.target.value })}
        />
      </Field>
      <Field label="Event type">
        <Select
          placeholder="Select event type"
          options={eventTypes}
          value={type}
          onValueChange={(type) => onChange({ ...details, type })}
        />
      </Field>
      <Field
        label="Number of guests"
        error={validGuests(guests) ? undefined : "Enter a whole number from 50 to 1,000."}
      >
        <NumberStepper
          min={50}
          max={1000}
          value={guests}
          decrementLabel="Remove one guest"
          incrementLabel="Add one guest"
          onValueChange={(guests) => onChange({ ...details, guests })}
        />
      </Field>
      <label className="-my-2 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          className="size-4 cursor-pointer accent-primary"
          checked={tableware}
          onChange={(e) => onChange({ ...details, tableware: e.target.checked })}
        />{" "}
        Include tableware
      </label>
    </fieldset>
  );
}

type Favorite = { saved: boolean; toggle: () => void };

export function Buttons({
  saved,
  toggle,
  details,
  reset,
}: Favorite & { details: Details; reset: () => void }) {
  return (
    <div className="grid gap-3.5">
      <BookingDialog details={details}>
        <Button>
          Book now <ArrowRight aria-hidden="true" />
        </Button>
      </BookingDialog>
      <MenuDrawer>
        <Button variant="secondary">
          <BookOpen aria-hidden="true" />
          View menu
        </Button>
      </MenuDrawer>
      <Button variant="outline" aria-pressed={saved} onClick={toggle}>
        <Heart aria-hidden="true" className={saved ? "fill-current" : ""} />
        Save to favorites
      </Button>
      <Button variant="ghost" onClick={reset}>
        <RotateCcw aria-hidden="true" />
        Reset preview
      </Button>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 border-t pt-5">
        <div className="flex items-center gap-2">
          <BookingDialog details={details}>
            <Button size="icon" aria-label="New booking preview">
              <Plus aria-hidden="true" />
            </Button>
          </BookingDialog>
          <MenuDrawer>
            <Button variant="outline" size="icon" aria-label="Open menu">
              <ArrowUpRight aria-hidden="true" />
            </Button>
          </MenuDrawer>
        </div>
        <Button loading size="sm" className="bg-secondary text-muted-foreground">
          Loading
        </Button>
      </div>
    </div>
  );
}

export function Package({ saved, toggle }: Favorite) {
  return (
    <HoverLift className="space-y-4">
      <div className="relative">
        <Image
          alt="A brass platter of saffron chicken biryani"
          src={feast}
          sizes="(max-width: 719px) 95vw, (max-width: 1023px) 47vw, 330px"
          loading="eager"
          className="aspect-[3/2] max-h-56 w-full rounded-xl object-cover"
        />
        <Badge variant="champagne" className="absolute top-3 left-3 gap-1.5 bg-ivory text-forest">
          <Star className="fill-gold text-gold" aria-hidden="true" /> Featured
        </Badge>
        <Button
          className="absolute top-2.5 right-2.5 bg-card text-primary shadow-sm hover:bg-ivory"
          size="icon"
          aria-label="Favorite Royal Wedding Feast"
          aria-pressed={saved}
          onClick={toggle}
        >
          <Heart className={saved ? "size-5 fill-primary" : "size-5"} aria-hidden="true" />
        </Button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div>
          <CardTitle>{title}</CardTitle>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
            <span>
              <strong className="text-sm font-semibold text-primary">BDT 850</strong> / guest
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <UsersRound aria-hidden="true" className="size-4" />
              Min. 50
            </span>
          </p>
        </div>
        <MenuDrawer>
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0 bg-secondary"
            aria-label="View Royal Wedding Feast menu"
          >
            <ArrowUpRight aria-hidden="true" className="size-5" />
          </Button>
        </MenuDrawer>
      </div>
    </HoverLift>
  );
}

export function Badges() {
  return (
    <div className="flex flex-wrap gap-3">
      <Badge variant="success">
        <CircleCheck aria-hidden="true" />
        Completed
      </Badge>
      <Badge variant="waiting">
        <Clock3 aria-hidden="true" />
        Pending
      </Badge>
      <Badge variant="progress">
        <Check aria-hidden="true" />
        Confirmed
      </Badge>
      <Badge variant="destructive">
        <CircleX aria-hidden="true" />
        Cancelled
      </Badge>
      <Badge variant="neutral">
        <RotateCcw aria-hidden="true" />
        Refunded
      </Badge>
      <Badge variant="champagne">
        <ChefHat aria-hidden="true" />
        Chef’s pick
      </Badge>
    </div>
  );
}

export function Loading() {
  return (
    <div className="space-y-4" role="status">
      <span className="sr-only">Loading package preview</span>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export function Bookings() {
  return (
    <Table label="Example bookings">
      <TableHeader>
        <TableRow>
          {["Event", "Guests", "Booking", "Payment", "Total (BDT)"].map((label) => (
            <TableHead key={label} className="last:text-right">
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {[
          ["Garden wedding", 100, "Confirmed", "Pending", 85000],
          ["Summer banquet", 75, "Completed", "Paid", 63750],
          ["Team lunch", 60, "Pending", "Pending", 51000],
        ].map(([event, guests, status, payment, total]) => (
          <TableRow key={event}>
            <TableHead scope="row" className="font-medium">
              {event}
            </TableHead>
            <TableCell>{guests}</TableCell>
            <TableCell>
              <Badge
                variant={
                  status === "Completed"
                    ? "success"
                    : status === "Confirmed"
                      ? "progress"
                      : "waiting"
                }
              >
                {status}
              </Badge>
            </TableCell>
            <TableCell>{payment}</TableCell>
            <TableCell className="text-right">{total?.toLocaleString("en-US")}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
