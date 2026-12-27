import { afterEach, expect, test, vi } from "vitest";
import { apiOrigin, apiUrl, publicApiUrl } from "@/lib/api-url.mjs";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("the browser uses a same-origin path and Next.js resolves the Express origin", () => {
  expect(apiUrl).toBe("/api/v1");
  expect(publicApiUrl()).toBe("http://localhost:5000/api/v1");
  expect(publicApiUrl("https://api.example/api/v1/")).toBe("https://api.example/api/v1");
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example/api/v1");
  expect(apiOrigin()).toBe("https://api.example");
  expect(apiOrigin("http://api:5000/")).toBe("http://api:5000");
});

test("malformed API settings are rejected without reporting their contents", () => {
  for (const value of [
    "",
    "ftp://api.example",
    "https://user:private@api.example",
    "https://api.example/extra",
    "https://api.example?key=private",
    "https://api.example#private",
  ]) {
    expect(() => apiOrigin(value)).toThrow(/^API_INTERNAL_ORIGIN [^.]+\.$/);
    expect(() => publicApiUrl(value + "/api/v1")).toThrow(/^NEXT_PUBLIC_API_URL [^.]+\.$/);
  }
  expect(() => publicApiUrl("https://api.example")).toThrow(/NEXT_PUBLIC_API_URL/);
});
