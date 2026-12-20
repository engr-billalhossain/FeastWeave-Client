import type { MetadataRoute } from "next";
import { publicSite } from "@/lib/site-origin";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/packages", "/about", "/contact"].map((path) => ({
    url: new URL(path, publicSite).href,
  }));
}
