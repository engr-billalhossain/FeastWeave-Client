import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import table from "@/assets/wedding-table.webp";
import { Button } from "@/components/ui/button";

export const metadata = { title: "About Us | FeastWeave" };

export default function AboutPage() {
  return (
    <article className="public-container grid flex-1 items-center gap-10 py-14 md:grid-cols-[1.3fr_1fr] lg:gap-20 lg:py-20">
      <div className="max-w-xl">
        <p className="eyebrow text-gold">About us</p>
        <h1 className="mt-4 editorial text-4xl sm:text-5xl">A place at the table</h1>
        <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground">
          <p>
            FeastWeave brings event hosts and local caterers together. Whether it’s a family lunch
            or a wedding reception, start with the food you want to share and the number of people
            you’re inviting.
          </p>
          <p>
            Compare what’s on each menu, the minimum guest count, and the cost per person. Your
            request keeps those terms while the caterer checks the date. Payment comes after the
            event.
          </p>
          <p>
            Run a catering business?{" "}
            <Link
              className="font-medium text-primary underline underline-offset-4"
              href="/contact#partners"
            >
              Talk to us about becoming a partner.
            </Link>
          </p>
        </div>
        <Button asChild className="mt-8 rounded-full">
          <Link href="/packages">
            Explore Catering Services <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <Image
        src={table}
        alt="A wedding table set with sharing platters and flowers"
        className="aspect-[5/4] w-full rounded-2xl object-cover"
        sizes="(min-width: 1280px) 500px, (min-width: 768px) 40vw, 90vw"
      />
    </article>
  );
}
