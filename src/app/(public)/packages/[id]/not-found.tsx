import Link from "next/link";
import { ArrowUpRight, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PackageNotFound() {
  return (
    <div className="public-container flex flex-1 items-center justify-center py-20">
      <div className="max-w-lg text-center">
        <div className="mx-auto mb-6 grid size-14 place-items-center rounded-full bg-secondary text-primary">
          <Utensils className="size-6" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <p className="eyebrow text-gold">404 · Package not found</p>
        <h1 className="mt-4 editorial text-4xl sm:text-5xl">We couldn’t find that menu</h1>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          The link may be out of date, or the caterer has removed the package. There are plenty of
          other menus to explore.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/packages">
              Browse all packages <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Return home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
