import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Handshake, Mail, Phone } from "lucide-react";

import service from "@/assets/home/service.webp";
import { ContactForm } from "@/components/public/contact-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Reveal } from "@/components/ui/motion";
import { support } from "@/lib/public-site";

export const metadata = {
  title: "Contact Us | FeastWeave",
  description:
    "Reach the FeastWeave team about an event, a menu, a booking or a catering partnership.",
};

export default function ContactPage() {
  return (
    <div className="flex-1 py-14 lg:py-20">
      <div className="public-container grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <Reveal>
          <p className="eyebrow text-gold">Contact</p>
          <h1 className="mt-4 editorial text-4xl sm:text-5xl">Let’s talk about your event.</h1>
          <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">
            Questions about a menu, a booking or an upcoming celebration? Share your event date,
            location and approximate guest count so we can point you in the right direction.
          </p>

          <address className="mt-8 flex flex-col items-start gap-1 font-medium not-italic">
            <a
              href={`mailto:${support.email}`}
              className="inline-flex min-h-12 max-w-full items-center gap-3 rounded-sm hover:underline"
            >
              <Mail aria-hidden="true" className="size-5 shrink-0 text-gold" />
              <span className="wrap-anywhere">{support.email}</span>
            </a>
            <a
              href={`tel:${support.phone}`}
              className="inline-flex min-h-12 items-center gap-3 rounded-sm hover:underline"
            >
              <Phone aria-hidden="true" className="size-5 shrink-0 text-gold" />
              {support.phoneLabel}
            </a>
          </address>

          <Image
            src={service}
            alt="A caterer carefully preparing individual dishes for service"
            className="mt-10 aspect-[5/3] w-full rounded-2xl object-cover shadow-card"
            sizes="(min-width: 1024px) 520px, 90vw"
          />
          <p className="mt-3 text-sm text-muted-foreground">
            Every enquiry starts with the food you want to share.
          </p>
        </Reveal>

        <div className="grid min-w-0 gap-6">
          <Reveal>
            <Card className="lg:p-2">
              <CardHeader>
                <p className="eyebrow text-gold">Send a message</p>
                <h2 className="editorial text-3xl">How can we help?</h2>
              </CardHeader>
              <CardContent>
                <ContactForm />
              </CardContent>
            </Card>
          </Reveal>

          <Reveal>
            <Card id="partners" className="border-champagne/60 bg-champagne/15 lg:p-2">
              <CardHeader>
                <p className="mb-2 eyebrow text-gold">Partner enquiries</p>
                <h2 className="editorial text-3xl">Become a catering partner</h2>
              </CardHeader>
              <CardContent>
                <p className="mb-6 leading-relaxed text-muted-foreground">
                  Introduce your catering business by email. Include your service area, a sample
                  menu and the number of guests you can serve. Partner enquiries are informational
                  only — they do not create an account or grant dashboard access.
                </p>
                <Button asChild className="rounded-full">
                  <a href={`mailto:${support.email}?subject=Catering%20partner%20enquiry`}>
                    Email our team <ArrowUpRight aria-hidden="true" />
                  </a>
                </Button>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </div>

      <div className="public-container mt-14 flex items-center gap-3 text-sm text-muted-foreground lg:mt-20">
        <Handshake aria-hidden="true" className="size-5 shrink-0 text-gold" />
        <p>
          Looking for menus instead?{" "}
          <Link
            href="/packages"
            className="font-semibold text-primary underline underline-offset-4"
          >
            Explore catering services
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
