/* global URL, process */

function httpOrigin(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
  } catch {
    // Only report the setting name. A malformed URL could include credentials.
  }
  return null;
}

// Only the public endpoint belongs in the browser bundle.
export function publicApiUrl(value = "http://localhost:5000/api/v1") {
  const base = value.replace(/\/+$/, "");
  const origin = httpOrigin(base);
  if (!origin || base !== origin + "/api/v1") {
    throw new Error("NEXT_PUBLIC_API_URL must be an HTTP(S) origin followed by /api/v1.");
  }
  return base;
}

export const apiUrl = publicApiUrl(process.env.NEXT_PUBLIC_API_URL);

// The Next.js callers supply their private override. Default to the public API host.
export function apiOrigin(value = new URL(apiUrl).origin) {
  const origin = value.replace(/\/+$/, "");
  if (origin !== httpOrigin(origin)) {
    throw new Error("API_INTERNAL_ORIGIN must be an HTTP(S) origin without a path.");
  }
  return origin;
}
