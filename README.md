# FeastWeave Client

FeastWeave connects event organizers with catering businesses. Customers compare menus and request service at a fixed price per guest. Managers confirm availability and record delivery. Administrators manage access, moderate the catalogue and investigate booking or payment issues.

**Project status** — Home, Catering Services, package details, About Us and Contact are available, with route-specific skeletons and custom 401, 404 and error screens. A floating FeastWeave Assistant recommends real public menus using deterministic guest and budget checks on Express and structured Gemini package selection. The Contact form validates name, email, topic and message, then prepares a draft in the visitor's email app; it never claims delivery because no message-delivery endpoint is configured. The marketplace supports debounced name search, category and price-per-guest filters, price sorting, pagination and a live result count, with every filter reflected in the URL. The homepage uses the [public catalogue endpoints](docs/engineering/api-contracts.md#catalogue) for featured menus, categories and approved feedback. Login, registration, session-aware navigation and role-specific dashboards use Better Auth. Customers can request bookings, receive persistent in-app notifications, review eligible completed and paid bookings, and pay the immutable full balance through sandbox SSLCOMMERZ checkout. Customers and managers can edit personal profiles; managers can also maintain business details and an owned business photo. The server verifies ownership, booking transitions and payments. No live deployment or payment success is implied by local tests.

## Release review

Read the [audit, role matrix and verification results](docs/delivery/release-audit.md) and [deployment guide](docs/delivery/deployment.md). Copy [.env.example](.env.example) for a local setup. Set `SITE_ORIGIN` to the canonical browser origin for shared links, sitemap and robots metadata. Configuration changes require a new client build.

Customer workspaces include saved menus, message history and printable summaries for accepted events. Managers have a monthly calendar, grouped service events, payment details and published reviews. Admins can publish consented reviews, correct text without repricing, manage featured packages and inspect outstanding balances. Use the server's one-time `db:admin` command to enroll the first verified operator. Configure Resend for password recovery, address verification and email changes.

## Local development

Use npm with Node.js 22.22.2+ on the 22.x line, 24.15+ on the 24.x line, or 26+. Run the commands below in the client. In a separate terminal, install the dependencies in **FeastWeave Server** with `npm ci` and run `npm run dev:local` for a persistent local MongoDB replica set. To use a configured database, follow the [server setup](https://github.com/engr-billalhossain/FeastWeave-Server#authentication) and use `npm run dev` there.

```sh
npm ci
npm run dev
```

Open [FeastWeave](http://localhost:3000) to browse the [public layout](docs/design/public-layout.md). Use the [navigation preview](http://localhost:3000/dev/navigation) to try guest, loading and role-specific menus without a real account. This preview is available only during development.

Run the companion server version with the public catalogue routes. Restart an older `npm run dev:local` process after updating it. With an empty database, the [featured endpoint](http://localhost:5000/api/v1/packages?featured=true&pageSize=3) returns an empty list. Home offers occasion searches and an event enquiry, and hides testimonials until eligible reviews exist. A 404 from this endpoint means the API route is missing.

Try [Register](http://localhost:3000/register) and [Login](http://localhost:3000/login) using the configured hostname. Email/password works with `dev:local`. For Google authentication, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on Express and configure [the Google callback](docs/engineering/api-contracts.md#identity-and-profiles). Keep all authentication secrets on the server.

For assistant recommendations, set `GEMINI_API_KEY` in FeastWeave Server. The default `GEMINI_MODEL` is `gemini-3.5-flash-lite`. Keep the key out of the client project and all `NEXT_PUBLIC_*` variables.

Open [Dashboard](http://localhost:3000/dashboard) to enter the workspace for the current role. Next.js checks the session with Express. The browser waits for Better Auth to finish restoring the session, obtains a short-lived JWT and checks [`GET /api/v1/me`](docs/engineering/api-contracts.md#identity-and-profiles) before rendering private content. A failed network check offers a retry. The browser keeps the JWT only for that request.

Admins can open the [Admin dashboard](http://localhost:3000/dashboard/admin) to review platform activity, manage managers and customers, moderate packages, maintain categories, inspect bookings and investigate issues, and monitor transactions. Privileged changes require an audit reason; payment status remains read-only and provider-verified. For an existing database, run `npm run db:setup` in FeastWeave Server before starting the updated API. The `dev:local` command runs setup automatically. See the [admin API](docs/engineering/api-contracts.md#administration-and-reporting) and [category API](docs/engineering/api-contracts.md#category-management) contracts.

On the [service health page](http://localhost:3000/health), **API online** confirms that the browser received a valid response from [the health endpoint](http://localhost:5000/api/v1/health). Use **Check now** for another sample. The chart keeps up to 12 successful checks in memory. If the server is stopped, the page still loads and offers a retry.

Explore the [development component library](http://localhost:3000/dev/design-system) to try the [FeastWeave design system](docs/design/design-system.md) and copy React examples. It runs without the API and returns a 404 in production.

Next.js forwards both `/api/auth/*` and `/api/v1/*` to Express. Set `API_INTERNAL_ORIGIN` in the client `.env` to the Express origin, normally `http://localhost:5000`. If omitted, Next.js uses the origin of `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:5000/api/v1`. Keep the server's `CLIENT_ORIGIN` equal to the exact browser origin. Restart after changes and rebuild for production.

If login and home categories both fail, open [API readiness through Next.js](http://localhost:3000/api/v1/ready). If [direct readiness](http://localhost:5000/api/v1/ready) also fails, check the **FeastWeave Server** terminal and database connection. For the database configured in the server's `.env`, run `npm run dev` in that directory and wait for `API listening`. The `dev:local` script uses a separate database.

### Photo uploads and password recovery

Install the updated **FeastWeave Server** dependencies with `npm ci` on a fresh checkout. Add the following values to the **server** `.env` and restart Express. The Next.js client needs no provider credentials.

| Server setting      | Where to get it                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `IMGBB_API_KEY`     | Generate an [ImgBB API key](https://api.imgbb.com/).                                                              |
| `RESEND_API_KEY`    | Create a [Resend sending key](https://resend.com/api-keys).                                                       |
| `RESEND_FROM_EMAIL` | Use a plain address such as `accounts@yourdomain.com` on a [verified sending domain](https://resend.com/domains). |

Set both Resend variables together. For a test sent only to the email address of the Resend account, [Resend allows `onboarding@resend.dev`](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain). Keep `CLIENT_ORIGIN` equal to the browser origin, normally `http://localhost:3000` in development. Use the public HTTPS origin in production.

- **Photos** can be selected during email registration, in [Customer profile](http://localhost:3000/dashboard/customer/profile), in [Manager profile](http://localhost:3000/dashboard/manager/profile) for personal and business photos, in the [Manager package editor](http://localhost:3000/dashboard/manager/packages) for covers and dishes, and in [Admin categories](http://localhost:3000/dashboard/admin/categories). Use a still JPEG, PNG or WebP up to 10 MB and 40 megapixels. ImgBB links are publicly viewable. Removing a photo detaches it from the form or record and leaves the hosted file intact.
- **Password recovery** starts at [Forgot password?](http://localhost:3000/forgot-password) on Login. The email link works once for 30 minutes. After a successful reset, all previous sessions end and the account receives a confirmation email.

Run `npm test -- test/auth.test.tsx test/media.test.tsx` here and `npm run test:db` in the server. These tests simulate provider responses. Live checks require the settings above.

### Dashboard analytics

Open your [dashboard](http://localhost:3000/dashboard) to see personal, business or platform activity. The [Admin analytics view](http://localhost:3000/dashboard/admin/analytics) opens the monthly table alongside the charts. Select this month, this year or a custom date range. Booking counts and outstanding balances use the request date. Verified payments and refunds use their own dates in Asia/Dhaka. Current account and package counts stay visible across periods.

Refunded payments remain in gross revenue and successful transaction counts. A refund reduces net in its reversal month. See the [API contract](docs/engineering/api-contracts.md#dashboard-analytics) for the reporting rules. Update the companion server, run `npm run db:setup` for an existing database and restart the API. Run `npm run test:db` in the server and `npm test -- test/analytics.test.tsx` here to compare the [seeded totals](docs/delivery/test-plan.md#reference-dataset-for-t25) with the dashboard.

### Sandbox payment verification

Follow the [server's sandbox setup](https://github.com/engr-billalhossain/FeastWeave-Server#sandbox-payments) before testing checkout. SSLCOMMERZ credentials belong only in the server `.env`. The browser never supplies an amount or merchant secret, and callback pages only display the payment state retrieved from the authenticated API.

1. Configure the API with `SSLCOMMERZ_ENVIRONMENT=sandbox`, the sandbox merchant `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD`, and `API_PUBLIC_ORIGIN` pointing to an HTTPS-reachable API or development tunnel. Keep production credentials and live mode out of this check. Restart the API.
2. Sign in as a Customer, create a booking, and use a Manager account to advance it to **Completed**. Return as the booking owner and open its details or Payment history.
3. Start checkout. Confirm the hosted page is on `sandbox.sslcommerz.com` and the full amount matches the saved booking total. Complete a transaction using the sandbox methods and test credentials supplied by SSLCOMMERZ.
4. Confirm that the customer result becomes **Payment verified** only after server validation. Confirm the manager sees the verified attempt and that the outstanding balance is removed.
5. Run the server integration and gateway adapter tests. Repeat a callback and submit a forged return status/amount; the ledger must contain one settlement and one receipt notice, and unverified evidence must never set Paid.

```sh
# In FeastWeave Server
npm test
npm run test:db

# In FeastWeave Client
npm test -- test/payment-ui.test.tsx
```

Use the official [SSLCOMMERZ validation](https://developer.sslcommerz.com/doc/v4/order-validation.html), [IPN](https://sandbox.sslcommerz.com/doc/v4/ipn.html), and [transaction query](https://developer.sslcommerz.com/doc/v4/order-query.html) references for current sandbox instructions. Do not use live payment credentials or customer card data for this walkthrough.

For [MongoDB setup and development data](docs/engineering/data-model.md#setup-and-verification), run the database commands in **FeastWeave Server**. Keep `MONGODB_URI` and `MONGODB_DB` in the server environment. The [readiness endpoint](http://localhost:5000/api/v1/ready) checks database connectivity. The health panel can still run with an unconfigured development API.

| Command                                   | Purpose                                         |
| ----------------------------------------- | ----------------------------------------------- |
| `npm run dev`                             | Start Next.js with Turbopack                    |
| `npm run build`                           | Create a production build                       |
| `npm start`                               | Serve the production build                      |
| `npm test`                                | Test home, catalogue, auth, navigation and UI   |
| `npm run typecheck`                       | Generate route types and run TypeScript         |
| `npm run lint`                            | Check TypeScript, Next.js and React Hooks rules |
| `npm run format` / `npm run format:check` | Apply or check Prettier formatting              |

### Browser end-to-end tests

Run `npm run test:e2e` from this repository when the companion FeastWeave Server checkout is at `..\FeastWeave Server`. The Playwright web servers use a fresh in-memory MongoDB replica set with synthetic data; they do not use the development database or real provider credentials. Install Chromium once with `npm exec -- playwright install chromium`. Set `FEASTWEAVE_SERVER_DIR` if the server checkout is elsewhere. The suite covers guest returns, private account persistence, saving menus, customer submission, manager acceptance and delivery, payment history, admin correction, dashboard routes, keyboard access and responsive widths. It generates throwaway credentials at runtime and disables trace capture to avoid recording sign-in material. Hosted checkout and provider delivery require separate sandbox checks.

## Client structure

- `src/app/` contains the Next.js App Router layout, page, Tailwind CSS theme, TanStack Query provider, Motion preferences and Sonner notifications.
- `src/app/(public)/` shares the navbar and footer in `src/components/public/`. Public destinations and support details live in `src/lib/public-site.ts`.
- `src/app/dashboard/[role]/layout.tsx` checks the requested workspace. `src/components/auth/dashboard-guard.tsx` rechecks access in the browser. Each private data request must also enforce authorization in Express. Run `npm test` here for session restoration and renewal checks and `npm run test:db` in FeastWeave Server for the JWT and ownership integration suite.
- `components.json` configures shadcn/ui. Shared components live under `src/components/ui/` and use the `@/lib/utils` class helper. Add components with `npx shadcn@latest add <component>`.
- `src/components/health-panel.tsx` shows the live health check with Lucide React icons and a Recharts chart. `src/components/refresh-form.tsx` uses React Hook Form and Zod to validate the refresh interval.
- `src/lib/health.ts` calls the API and validates the JSON response. The page can be built without a running server.

## How a booking works

1. **Choose a menu.** The customer checks the minimum guest count, included items and per-person price. FeastWeave Assistant can narrow the choices by budget and preferences.
2. **Request service.** The API saves a copy of the selected offer. At BDT 500 per person for 100 guests, the booking total stays at BDT 50,000 even if the price changes later.
3. **Track delivery.** The manager accepts or declines the request. After acceptance, the customer can follow preparation and service through completion.
4. **Pay after delivery.** Only the booking owner can pay the full balance. The API verifies settlement with SSLCOMMERZ before issuing a receipt. A failed attempt leaves the balance visible.

## Documentation

| Area        | Start here                                                  | Related documents                                                                                                                                      |
| ----------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Product     | [Product overview](docs/product/overview.md)                | [Feature requirements](docs/product/requirements.md) · [Business rules](docs/product/business-rules.md) · [User stories](docs/product/user-stories.md) |
| Design      | [Screens and routes](docs/design/screens.md)                | [Design system](docs/design/design-system.md)                                                                                                          |
| Engineering | [System architecture](docs/engineering/architecture.md)     | [HTTP API](docs/engineering/api-contracts.md) · [MongoDB data model](docs/engineering/data-model.md)                                                   |
| Delivery    | [Implementation plan](docs/delivery/implementation-plan.md) | [Test coverage](docs/delivery/test-coverage.md) · [Test plan](docs/delivery/test-plan.md)                                                              |

## Implemented architecture

- **Web client** — Next.js App Router, TypeScript, Tailwind CSS and shadcn/ui. Public pages share a catalogue with the customer workspace. Each role has its own dashboard.
- **API and data** — Express, TypeScript and MongoDB. Better Auth handles sign-in. The API checks the current role and record ownership, calculates booking totals and verifies payments.
- **Integrations** — Google sign-in, ImgBB image processing, Resend password recovery, SSLCOMMERZ hosted checkout and Gemini recommendations grounded in published catalogue data. Provider-backed actions still require separately configured credentials and manual verification.

## Working on a feature

Start with the [coverage map](docs/delivery/test-coverage.md) to find the behavior, user story and test cases for a change. Check the [business rules](docs/product/business-rules.md) before changing who may act, how a booking advances or when payment is available. Keep affected screens, API contracts and tests in sync.

The [implementation plan](docs/delivery/implementation-plan.md#open-decisions) lists decisions that still need product or operational input.
