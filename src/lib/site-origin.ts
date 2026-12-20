import "server-only";

function siteOrigin() {
  const configured = process.env.SITE_ORIGIN;
  const hosted = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const value = configured ?? (hosted ? "https://" + hosted : "http://localhost:3000");
  if (URL.canParse(value)) {
    const url = new URL(value);
    if (["http:", "https:"].includes(url.protocol) && url.href === url.origin + "/") return url;
  }
  throw new Error("SITE_ORIGIN must contain a public HTTP or HTTPS origin only.");
}
export const publicSite = siteOrigin();
