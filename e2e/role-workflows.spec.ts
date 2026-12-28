import { expect, test, type Page } from "@playwright/test";

const api = process.env.PLAYWRIGHT_API_ORIGIN ?? "http://127.0.0.1:45505";
const origin = process.env.PLAYWRIGHT_CLIENT_ORIGIN ?? "http://127.0.0.1:45506";
async function login(page: Page, role: "customer" | "manager" | "admin") {
  const login = await page.request.post("/api/auth/sign-in/email", {
    headers: { Origin: origin },
    data: {
      email: "flow-" + role + "@example.test",
      password: process.env.FEASTWEAVE_E2E_PASSWORD,
    },
  });
  expect(login.status()).toBe(200);
}
async function fits(page: Page, width: number) {
  await page.setViewportSize({ width, height: 844 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await expect
    .poll(
      () =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      { timeout: 3000, message: page.url() + " at " + width },
    )
    .toBeLessThanOrEqual(1);
}
async function packageId(page: Page) {
  const response = await page.request.get(api + "/api/v1/packages");
  expect(response.status()).toBe(200);
  return (await response.json()).data.find((p: { name: string }) => p.name === "Wedding feast")
    .id as string;
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("a guest retains a deep link and a signed-in customer cannot enter admin pages", async ({
  page,
}) => {
  await page.goto("/dashboard/customer/messages");
  await expect(page).toHaveURL(/\/login\?.*customer.*messages/);
  await login(page, "customer");
  await page.goto("/dashboard/admin/users");
  await expect(page).toHaveURL(/\/dashboard\/customer$/);
  await expect(page.getByRole("main")).toBeVisible();
});

test("a customer saves and removes a menu, requests an event, then a manager accepts it", async ({
  page,
  browser,
}) => {
  await login(page, "customer");
  const id = await packageId(page);
  await page.goto("/packages/" + id);
  await button(page, "Save package").click();
  await expect(button(page, "Saved")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/dashboard/customer/favorites");
  await expect(page.getByText("Wedding feast", { exact: true }).first()).toBeVisible();
  await fits(page, 375);
  await button(page, "Remove from saved").click();
  await button(page, "Remove").click();
  await expect(
    button(page, "Explore packages")
      .or(page.getByRole("link", { name: "Explore packages" }))
      .first(),
  ).toBeVisible();
  await page.goto("/book/" + id);
  await page.getByLabel("Event type").selectOption("Wedding");
  const day = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  await page.getByLabel("Event date").fill(day);
  await page.getByLabel("Event location").fill("Banquet Hall, Dhanmondi, Dhaka");
  await fits(page, 375);
  await button(page, "Continue").click();
  await page.getByLabel("Contact number").fill("+8801700000000");
  await button(page, "Continue").click();
  await expect(page.getByRole("heading", { name: "Review your request" })).toBeVisible();
  const posted = page.waitForResponse(
    (r) => r.url().endsWith("/api/v1/bookings") && r.request().method() === "POST",
  );
  await button(page, "Send booking request").click();
  const response = await posted;
  expect(response.status()).toBe(201);
  const booking = (await response.json()).data;
  await expect(page.getByRole("heading", { name: "Your booking is pending" })).toBeVisible();
  await page.goto("/dashboard/customer/bookings/" + booking.id);
  await expect(button(page, "Cancel booking")).toBeVisible();
  await fits(page, 375);
  const manager = await browser.newPage({ baseURL: origin });
  try {
    await login(manager, "manager");
    await manager.goto("/dashboard/manager/bookings/" + booking.id);
    await button(manager, "Accept request").click();
    await button(manager, "Confirm acceptance").click();
    await expect(
      manager.getByText("Request accepted. Awaiting customer payment.").first(),
    ).toBeVisible();
    const request = manager.getByRole("row").filter({ hasText: booking.reference });
    await expect(request.getByRole("cell", { name: "Awaiting Payment" })).toBeVisible();
    await manager.goto("/dashboard/manager/calendar");
    await manager.getByLabel("Event month").fill(day.slice(0, 7));
    await manager.getByLabel("Search confirmed events").fill(booking.reference);
    await expect(manager.getByText("No matching bookings")).toBeVisible();
    await fits(manager, 768);
  } finally {
    await manager.close();
  }
  await page.reload();
  await expect(page.getByLabel("Status: Awaiting Payment")).toBeVisible();
  await expect(button(page, "Pay full amount")).toBeVisible();
  await expect(button(page, "Cancel booking")).toBeVisible();
  await expect(button(page, "Print or save as PDF")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("banner")).toBeHidden();
  await expect(page.getByText("Banquet Hall, Dhanmondi, Dhaka")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await page.goto("/dashboard/customer/messages");
  await expect(button(page, "Mark as read").first()).toBeVisible();
  await button(page, "Mark as read").first().click();
  await expect(page.getByText(/· Read/).first()).toBeVisible();
});

test("manager advances an assigned event through delivery on or after its service day", async ({
  page,
}) => {
  await login(page, "manager");
  await page.goto("/dashboard/manager/events");
  await page.getByLabel("Search confirmed events").fill("Demo C1");
  await expect(page.getByText("Demo C1").first()).toBeVisible();
  await fits(page, 1280);
  await page
    .getByRole("article")
    .filter({ hasText: "Demo C1" })
    .filter({ has: button(page, "Advance event") })
    .getByRole("button", { name: "Details" })
    .click();
  for (const stage of ["Preparation", "In Progress", "Completed"]) {
    await button(page, "Move to " + stage).click();
    const updated = page.waitForResponse(
      (r) => r.url().endsWith("/progress") && r.request().method() === "POST",
    );
    await button(page, "Confirm status change").click();
    expect((await updated).status()).toBe(200);
    await expect(page.getByText("Event moved to " + stage + ".").first()).toBeVisible();
  }
  await page.reload();
  await expect(
    page.getByText("Completed", { exact: true }).filter({ visible: true }).first(),
  ).toBeVisible();
});
test("admin inspects a menu and filters completed balances", async ({ page }) => {
  await login(page, "admin");
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto("/dashboard/admin/packages");
  await expect(page.getByText("Wedding feast").first()).toBeVisible();
  await fits(page, 375);
  await fits(page, 1440);
  await page
    .getByRole("row")
    .filter({ hasText: "Wedding feast" })
    .getByRole("button", { name: "Review" })
    .click();
  await page.getByText("Correct listing and menu").click();
  await expect(page.getByRole("textbox", { name: "Package name", exact: true })).toHaveValue(
    "Wedding feast",
  );
  await page.getByLabel("Package description").fill("A catered wedding menu with seasonal sides.");
  await page.getByLabel("Reason for correction").fill("Clarify included dishes.");
  await button(page, "Save corrections").click();
  await expect(page.getByText("Catalogue text updated.").first()).toBeVisible();
  await expect(page.getByText("A catered wedding menu with seasonal sides.").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/dashboard/admin/bookings?awaiting=true");
  await expect(page.getByLabel("Completed with balance due")).toBeChecked();
  await expect(page.getByText("Demo C2").first()).toBeVisible();
  await fits(page, 768);
});

for (const role of ["customer", "manager"] as const) {
  test(role + " can inspect a scoped payment and open its original booking", async ({ page }) => {
    await login(page, role);
    await page.goto("/dashboard/" + role + "/payments");
    const payment = page.getByRole("button", { name: /Payment details for/ }).first();
    await expect(payment).toBeVisible();
    await fits(page, 375);
    await payment.click();
    const dialog = page.getByRole("dialog", { name: "Payment details" });
    await expect(dialog.getByText("Provider reference")).toBeVisible();
    const link = dialog.getByRole("link", { name: /Open booking/ });
    const destination = await link.getAttribute("href");
    expect(destination).toMatch(new RegExp("^/dashboard/" + role + "/bookings/[a-f0-9]{24}$"));
    await link.click();
    await expect(page).toHaveURL(origin + destination);
    await expect(page.getByText(/^(Wedding feast|Garden lunch)$/).first()).toBeVisible();
  });
}

const sections = {
  customer: ["", "packages", "bookings", "messages", "profile"],
  manager: ["", "packages", "bookings", "messages", "reviews", "team", "profile"],
  admin: ["", "customers", "managers", "analytics", "categories", "reviews", "transactions"],
};
for (const role of ["customer", "manager", "admin"] as const) {
  test(
    role + " workspace pages load with their real scoped API and no document overflow",
    async ({ page }) => {
      test.setTimeout(120000);
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.name));
      page.on("response", (response) => {
        const url = new URL(response.url());
        if (url.origin === api && response.status() >= 400)
          problems.push(response.status() + " " + url.pathname);
      });
      await login(page, role);
      await page.setViewportSize({ width: 375, height: 812 });
      for (const section of sections[role]) {
        const path = "/dashboard/" + role + (section ? "/" + section : "");
        await page.goto(path);
        await expect(page).toHaveURL(origin + path);
        const main = page.getByRole("main");
        await expect(main.getByRole("heading").first(), path).toBeVisible();
        await expect(main.locator('[aria-label^="Loading"]')).toHaveCount(0);
        await expect(main.getByRole("alert"), path).toHaveCount(0);
        await fits(page, 375);
        await fits(page, 1024);
        expect(problems, path).toEqual([]);
      }
    },
  );
}

test("customers confirm cancellation of their pending request and the history survives reload", async ({
  page,
}) => {
  await login(page, "customer");
  await page.goto("/dashboard/customer/bookings");
  await page
    .getByRole("row")
    .filter({ hasText: "Garden lunch" })
    .filter({ hasText: "Pending" })
    .getByRole("link", { name: "Details" })
    .click();
  await button(page, "Cancel booking").click();
  const confirmation = page.getByRole("dialog", { name: "Cancel this booking?" });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Yes, cancel booking" }).click();
  await expect(page.getByText("No payment due", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Cancelled", { exact: true }).first()).toBeVisible();
  await expect(button(page, "Cancel booking")).toHaveCount(0);
});

test("public search, sort and reload keep the same menu and private actions require sign-in", async ({
  page,
}) => {
  await page.goto("/packages");
  const search = page.getByLabel("Search packages by name");
  await search.fill("Garden lunch");
  await search.press("Enter");
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === "Garden lunch");
  await page.getByRole("combobox", { name: "Sort by" }).click();
  await page.getByRole("option", { name: "Price low to high" }).click();
  await expect(page).toHaveURL(/sort=priceAsc/);
  await page.reload();
  await expect(search).toHaveValue("Garden lunch");
  await expect(page.getByRole("combobox", { name: "Sort by" })).toHaveText("Price low to high");
  await expect(page.getByRole("heading", { name: "Garden lunch" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Office lunch" })).toHaveCount(0);
  await fits(page, 375);
  await page.getByRole("link", { name: /View details for Garden lunch/i }).click();
  await expect(page.getByRole("link", { name: "Sign in to book" }).first()).toBeVisible();
  await fits(page, 375);
});

test("metadata and private page headers are present on the served client", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  const reset = await request.get("/reset-password");
  expect(reset.headers()["referrer-policy"]).toBe("no-referrer");
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Disallow: /dashboard");
  const sitemap = await request.get("/sitemap.xml");
  const xml = await sitemap.text();
  expect(xml).toContain("/packages</loc>");
  expect(xml).not.toContain("/dashboard");
});
