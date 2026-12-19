import Link from "next/link";
import { ArrowUp, ArrowRight, Handshake, Mail, Phone } from "lucide-react";
import { faFacebookF } from "@fortawesome/free-brands-svg-icons/faFacebookF";
import { faLinkedinIn } from "@fortawesome/free-brands-svg-icons/faLinkedinIn";
import { faXTwitter } from "@fortawesome/free-brands-svg-icons/faXTwitter";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { publicLinks, support } from "@/lib/public-site";
import { ShareOnX } from "./share-on-x";
import { Wordmark } from "./wordmark";

const heading =
  "mb-4 font-display text-[21px] font-medium leading-tight tracking-tight text-champagne";
const link =
  "inline-flex min-h-11 items-center gap-3 rounded-sm transition-colors hover:text-champagne hover:underline underline-offset-4";
const social =
  "inline-flex size-11 items-center justify-center rounded-full border border-ivory/35 text-ivory transition-colors hover:border-champagne hover:bg-champagne hover:text-forest";

function BrandIcon({ icon: [width, height, , , path] }: typeof faFacebookF) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="size-[17px] fill-current">
      <path d={Array.isArray(path) ? path.join(" ") : path} />
    </svg>
  );
}

function Newsletter() {
  return (
    <section aria-labelledby="newsletter-title">
      <h2 id="newsletter-title" className={heading}>
        Newsletter
      </h2>
      <p className="max-w-[34ch] leading-relaxed">
        Seasonal menus and ideas for your next gathering.
      </p>
      <div className="mt-4 flex items-center rounded-full border border-ivory/40 bg-ivory/5 p-1">
        <Input
          type="email"
          autoComplete="off"
          aria-label="Newsletter email address"
          aria-describedby="newsletter-availability"
          placeholder="Your email address"
          disabled
          className="min-h-10 flex-1 rounded-full border-0 bg-transparent py-2 text-sm text-ivory shadow-none placeholder:text-ivory/75 disabled:opacity-100"
        />
        <Button
          size="icon"
          variant="secondary"
          disabled
          aria-label="Subscribe to newsletter"
          className="disabled:opacity-100"
        >
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      <p className="mt-2 pl-1 text-xs text-ivory/75" id="newsletter-availability">
        Subscriptions coming soon
      </p>
    </section>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-forest text-sm text-ivory/85">
      <div className="public-container">
        <div className="grid gap-x-8 gap-y-8 py-10 sm:grid-cols-2 sm:py-12 lg:grid-cols-[1.05fr_0.72fr_1.3fr_1.1fr] lg:gap-x-7 xl:gap-x-14">
          <div>
            <Wordmark inverse className="mb-3 sm:-mt-2.5" />
            <p className="max-w-[31ch] leading-relaxed">
              Bringing hosts and local caterers together, from family lunches to wedding feasts.
            </p>
            <div className="mt-5 flex gap-3">
              <a
                href={support.facebook}
                aria-label="Facebook"
                target="_blank"
                rel="noopener noreferrer"
                className={social}
              >
                <BrandIcon {...faFacebookF} />
              </a>
              <a
                href={support.linkedin}
                aria-label="LinkedIn"
                target="_blank"
                rel="noopener noreferrer"
                className={social}
              >
                <BrandIcon {...faLinkedinIn} />
              </a>
              <ShareOnX className={social}>
                <BrandIcon {...faXTwitter} />
              </ShareOnX>
            </div>
          </div>
          <nav aria-label="Footer">
            <h2 className={heading}>Quick links</h2>
            <ul className="-my-2 grid grid-cols-2 sm:grid-cols-1">
              {publicLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link className={link} href={href}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <section aria-labelledby="contact-title" className="min-w-0">
            <h2 id="contact-title" className={heading}>
              Get in touch
            </h2>
            <address className="-my-2 flex flex-col items-start not-italic">
              <a className={link} href={`tel:${support.phone}`}>
                <Phone aria-hidden="true" className="size-[17px] shrink-0 text-champagne" />
                {support.phoneLabel}
              </a>
              <a className={link + " max-w-full"} href={`mailto:${support.email}`}>
                <Mail aria-hidden="true" className="size-[17px] shrink-0 text-champagne" />
                <span className="wrap-anywhere">{support.email}</span>
              </a>
              <Link className={link} href="/contact#partners">
                <Handshake aria-hidden="true" className="size-[17px] shrink-0 text-champagne" />
                Partner enquiries
              </Link>
            </address>
          </section>
          <Newsletter />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-ivory/20 py-4 text-[13px] text-ivory/80">
          <p>© {new Date().getFullYear()} FeastWeave. All rights reserved.</p>
          <a href="#top" className={link}>
            Back to top <ArrowUp aria-hidden="true" className="size-4 text-champagne" />
          </a>
        </div>
      </div>
    </footer>
  );
}
