import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { support } from "@/lib/public-site";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = { title: "Contact | FeastWeave" };

export default function ContactPage() {
  return (
    <div className="public-container grid flex-1 items-center gap-10 py-14 md:grid-cols-2 lg:gap-20 lg:py-20">
      <section>
        <p className="eyebrow text-gold">Contact</p>
        <h1 className="mt-4 editorial text-4xl sm:text-5xl">Let’s talk about your event</h1>
        <p className="mt-5 mb-4 max-w-md text-muted-foreground">
          Have a question about menus or bookings? Share your event date, location, and approximate
          guest count.
        </p>
        <address className="flex flex-col items-start font-medium text-primary not-italic">
          <a
            href={`mailto:${support.email}`}
            className="inline-flex min-h-12 max-w-full items-center gap-3 hover:underline"
          >
            <Mail aria-hidden="true" className="size-5 shrink-0 text-gold" />
            <span className="wrap-anywhere">{support.email}</span>
          </a>
          <a
            href={`tel:${support.phone}`}
            className="inline-flex min-h-12 items-center gap-3 hover:underline"
          >
            <Phone aria-hidden="true" className="size-5 text-gold" />
            {support.phoneLabel}
          </a>
        </address>
      </section>
      <Card id="partners" className="lg:p-5">
        <CardHeader>
          <p className="mb-2 eyebrow text-gold">Partner enquiries</p>
          <h2 className="editorial text-3xl">Become a Catering Partner</h2>
        </CardHeader>
        <CardContent>
          <p className="mb-6 text-muted-foreground">
            Introduce your catering business by email. Include your service area, a sample menu, and
            the number of guests you can serve.
          </p>
          <Button asChild className="rounded-full">
            <a href={`mailto:${support.email}?subject=Catering%20partner%20enquiry`}>
              Email our team <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
