import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import table from "@/assets/wedding-table.webp";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/motion";

export default function Home() {
  return (
    <section className="public-container grid flex-1 items-center gap-10 py-11 sm:py-14 md:grid-cols-[1.15fr_1fr] md:gap-6 lg:gap-12 lg:py-16">
      <Reveal className="text-center md:text-left">
        <p className="flex items-center justify-center gap-3 eyebrow text-[11px] text-gold sm:text-xs md:justify-start">
          <span aria-hidden="true" className="h-px w-9 bg-gold/65" />
          Curated event catering
          <span aria-hidden="true" className="h-px w-9 bg-gold/65 md:hidden" />
        </p>
        <h1 className="mt-5 editorial text-[clamp(2.2rem,10.6vw,4.75rem)] leading-[1.08] font-medium md:text-[clamp(2.6rem,5.25vw,4.8rem)]">
          Great Food.
          <br />
          Seamless <em className="font-normal text-gold">Events.</em>
        </h1>
        <p className="mx-auto mt-6 max-w-[30rem] text-base leading-relaxed text-pretty text-muted-foreground md:mx-0 lg:text-lg">
          Compare local caterers, explore their menus, and see what your gathering will cost per
          guest.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:justify-start xl:gap-x-8">
          <Button asChild className="min-h-13 rounded-full px-6 lg:px-5 xl:px-6">
            <Link href="/packages">
              Explore Catering Services <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Link
            href="/contact#partners"
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-primary underline decoration-gold/55 underline-offset-[6px] transition-colors hover:text-gold"
          >
            Become a Catering Partner <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </Reveal>
      <div className="relative mx-auto w-[94%] max-w-[32rem]">
        <div className="rounded-t-[50%_60%] rounded-b-[1.25rem] border border-gold/55 p-2 sm:p-2.5">
          <Image
            src={table}
            alt="Saffron rice and roast chicken served on a brass platter at a wedding table"
            sizes="(min-width: 1280px) 490px, (min-width: 768px) 40vw, (min-width: 550px) 490px, 86vw"
            loading="eager"
            fetchPriority="high"
            className="aspect-[1.18] h-auto w-full rounded-t-[50%_60%] rounded-b-xl object-cover"
          />
        </div>
      </div>
    </section>
  );
}
