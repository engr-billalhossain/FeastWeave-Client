import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "./globals.css";

import { Providers } from "./providers";
import { publicSite } from "@/lib/site-origin";
import banquet from "@/assets/home/banquet.webp";

const title = "FeastWeave | Event Catering";
const description =
  "Find local caterers, compare menus and plan your next event with clear pricing per guest.";
const image = {
  url: banquet.src,
  width: banquet.width,
  height: banquet.height,
  alt: "A catered banquet table",
};
export const metadata: Metadata = {
  metadataBase: publicSite,
  title,
  description,
  applicationName: "FeastWeave",
  openGraph: { type: "website", siteName: "FeastWeave", title, description, images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
