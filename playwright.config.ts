import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const serverDirectory =
  process.env.FEASTWEAVE_SERVER_DIR ?? resolve(process.cwd(), "..", "FeastWeave Server");
const apiOrigin = process.env.PLAYWRIGHT_API_ORIGIN ?? "http://127.0.0.1:45505";
const clientOrigin = process.env.PLAYWRIGHT_CLIENT_ORIGIN ?? "http://127.0.0.1:45506";

for (const origin of [clientOrigin, apiOrigin]) {
  if (new URL(origin).hostname !== "127.0.0.1")
    throw new Error("Playwright requires isolated loopback origins.");
}
process.env.FEASTWEAVE_E2E_PASSWORD ??= randomBytes(32).toString("hex");
export default defineConfig({
  expect: { timeout: 12000 },
  timeout: 90000,
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: clientOrigin,
    trace: "off",
    actionTimeout: 15000,
    ...devices["Desktop Chrome"],
  },
  webServer: [
    {
      command: "npm run e2e:server",
      cwd: serverDirectory,
      url: apiOrigin + "/api/v1/health",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        NODE_ENV: "test",
        FEASTWEAVE_E2E_PASSWORD: process.env.FEASTWEAVE_E2E_PASSWORD,
        E2E_API_PORT: String(new URL(apiOrigin).port),
        E2E_CLIENT_ORIGIN: clientOrigin,
      },
    },
    {
      command: `npm run dev -- --hostname 127.0.0.1 --port ${new URL(clientOrigin).port}`,
      url: clientOrigin,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        NEXT_PUBLIC_API_URL: apiOrigin + "/api/v1",
        API_INTERNAL_ORIGIN: apiOrigin,
        SITE_ORIGIN: clientOrigin,
        PLAYWRIGHT_TEST: "1",
      },
    },
  ],
});
