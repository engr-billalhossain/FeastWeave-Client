import { useState } from "react";
import { ArrowRight, Copy, Play, Sprout } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  HoverLift,
  Pressable,
  Reveal,
  Stagger,
  StaggerItem,
  usePrefersReducedMotion,
} from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { Specimen } from "./specimen";

const swatches = [
  ["Forest", "forest", "#173F35"],
  ["Ivory", "ivory", "#FAF7F0"],
  ["Champagne", "champagne", "#EBD4A4"],
  ["Sage", "secondary", "#E8EFE8"],
  ["Ink", "foreground", "#202A27"],
  ["Gold", "gold", "#86622D"],
] as const;

export function Foundations() {
  return (
    <Reveal className="grid gap-6 md:grid-cols-2">
      <Card className="md:col-span-2">
        <CardHeader>
          <h2 className="editorial text-3xl">Color palette</h2>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
          {swatches.map(([name, token, hex]) => (
            <button
              key={name}
              className="group grid gap-1 rounded-lg text-left"
              aria-label={"Copy " + name + " " + hex}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(hex);
                  toast.success(name + " copied.");
                } catch {
                  toast.error("Copy unavailable. Color value is " + hex);
                }
              }}
            >
              <span
                className="mb-2 block h-24 rounded-xl border"
                style={{ backgroundColor: "var(--" + token + ")" }}
              />
              <span className="flex items-center justify-between text-sm font-semibold">
                {name}
                <Copy
                  className="size-4 text-muted-foreground group-hover:text-primary"
                  aria-hidden="true"
                />
              </span>
              <span className="font-mono text-xs text-muted-foreground">{hex}</span>
            </button>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="editorial text-3xl">Typography</h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <p className="mb-2 eyebrow text-gold">Playfair Display · Editorial</p>
            <p className="editorial text-4xl sm:text-5xl">
              A shared <em>table</em>
            </p>
          </div>
          <div>
            <p className="mb-2 eyebrow text-gold">Manrope · Headings</p>
            <p className="font-heading text-2xl font-bold text-primary">Seasonal menus</p>
          </div>
          <div>
            <p className="mb-2 eyebrow text-gold">Inter · Body and controls</p>
            <p>Choose your menu, set the guest count, and review the total before you book.</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <h2 className="editorial text-3xl">Spacing & corners</h2>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {[4, 8, 12, 16, 24, 32, 48, 64].map((value) => (
              <li
                key={value}
                className="flex items-center gap-5 font-mono text-xs text-muted-foreground"
              >
                <span className="w-10">{value}px</span>
                <span className="h-2 rounded-full bg-primary" style={{ width: value }} />
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-primary">
            {[8, 12, 16].map((value) => (
              <span key={value} className="bg-secondary px-5 py-4" style={{ borderRadius: value }}>
                {value}px
              </span>
            ))}
          </div>
        </CardContent>
      </Card>
    </Reveal>
  );
}

export function MotionGallery() {
  const reduced = usePrefersReducedMotion();
  const [play, setPlay] = useState(0);
  const [presses, setPresses] = useState(0);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {reduced
            ? "Reduced motion is on. Previews stay still."
            : "Motion follows your device preference."}
        </p>
        <Button disabled={!!reduced} onClick={() => setPlay((value) => value + 1)}>
          <Play aria-hidden="true" />
          Replay motion
        </Button>
      </div>
      <div className="grid gap-6 min-[720px]:grid-cols-2">
        <Specimen
          title="Reveal"
          code={
            'import { Reveal } from "@/components/ui/motion";\n\nexport const Title = () => <Reveal>Seasonal menus</Reveal>;'
          }
        >
          <Reveal
            key={play}
            className="flex min-h-36 items-center justify-center gap-3 rounded-xl bg-forest p-4 text-center font-display text-3xl text-ivory"
          >
            <Sprout className="size-8 text-champagne" aria-hidden="true" />
            Seasonal menus
          </Reveal>
        </Specimen>
        <Specimen
          title="Stagger"
          code={
            'import { Stagger, StaggerItem } from "@/components/ui/motion";\n\nexport const Courses = () => (\n  <Stagger>\n    <StaggerItem>Starter</StaggerItem>\n    <StaggerItem>Main</StaggerItem>\n  </Stagger>\n);'
          }
        >
          <Stagger key={play} interval={0.1} className="grid gap-2">
            {["Starter", "Main course", "Dessert"].map((name, index) => (
              <StaggerItem
                key={name}
                className="flex gap-3 rounded-lg bg-secondary p-3 text-sm font-medium text-primary"
              >
                <span>0{index + 1}</span>
                {name}
              </StaggerItem>
            ))}
          </Stagger>
        </Specimen>
        <Specimen
          title="Hover lift"
          code={
            'import { HoverLift } from "@/components/ui/motion";\n\nexport const Preview = () => <HoverLift>Menu</HoverLift>;'
          }
        >
          <HoverLift className="grid min-h-32 place-items-center rounded-xl bg-ivory font-display text-2xl text-primary">
            Hover over this card
          </HoverLift>
        </Specimen>
        <Specimen
          title="Press"
          code={
            'import { Pressable } from "@/components/ui/motion";\n\nexport const Action = () => <Pressable>Press me</Pressable>;'
          }
        >
          <div className="flex flex-col items-center gap-3">
            <Pressable
              className={cn(buttonVariants(), "motion-safe:active:scale-100")}
              onClick={() => setPresses((n) => n + 1)}
            >
              Press me <ArrowRight aria-hidden="true" />
            </Pressable>
            <p className="text-sm text-muted-foreground" role="status">
              {presses} {presses === 1 ? "press" : "presses"}
            </p>
          </div>
        </Specimen>
      </div>
    </>
  );
}
