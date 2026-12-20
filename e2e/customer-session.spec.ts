import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("customer registration, profile update and session survive a reload", async ({ page }) => {
  test.setTimeout(60_000);
  const name = "E2E Customer";
  const email = `e2e-${randomUUID()}@example.test`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill(name);
  await page.getByRole("textbox", { name: "Email address", exact: true }).fill(email);
  await page
    .getByRole("textbox", { name: "Password", exact: true })
    .fill(process.env.FEASTWEAVE_E2E_PASSWORD!);
  await page
    .getByRole("textbox", { name: "Confirm password", exact: true })
    .fill(process.env.FEASTWEAVE_E2E_PASSWORD!);
  await page.getByRole("button", { name: "Create account" }).click();
  const accountMenu = page.getByRole("button", { name: "Profile menu for " + name });
  await expect(accountMenu).toBeVisible();

  await page.reload();
  await expect(accountMenu).toBeVisible();
  await page.goto("/dashboard/customer/profile");
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  await page.getByLabel("Phone number").fill("+8801700000000");
  await page.getByRole("textbox", { name: "Address", exact: true }).fill("E2E test address, Dhaka");
  const profileUpdate = page.waitForResponse(
    (response) => response.url().endsWith("/api/v1/me") && response.request().method() === "PATCH",
  );
  await page.getByRole("button", { name: "Save profile" }).click();
  expect((await profileUpdate).status()).toBe(200);

  await page.reload();
  await expect(page.getByLabel("Phone number")).toHaveValue("+8801700000000");
  await expect(page.getByRole("textbox", { name: "Address", exact: true })).toHaveValue(
    "E2E test address, Dhaka",
  );
});

test("public home supports keyboard focus and a narrow viewport without overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("main")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  const widths = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  const assistant = page.getByRole("button", { name: "Open FeastWeave catering assistant" });
  await assistant.click();
  await expect(page.getByRole("dialog", { name: "FeastWeave Assistant" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(assistant).toBeFocused();
});
