# Feature requirements

Each section defines observable behavior for the [screens and routes](../design/screens.md). The [business rules](business-rules.md) define permissions, pricing and state changes. The [coverage map](../delivery/test-coverage.md) links these behaviors to user stories and test cases.

## Deployment and public experience

### S01 Platform and delivery

- Build the web client with Next.js App Router and TypeScript. Use Tailwind CSS, shadcn/ui, Lucide React and Motion for React for the interface, React Hook Form and Zod for forms, TanStack Query for remote data, Sonner for notices and Recharts for charts.
- The [Express API](../engineering/api-contracts.md) uses TypeScript and MongoDB. Better Auth handles identity through its MongoDB adapter. The server verifies tokens and checks permissions before accessing private data. Integrations include SSLCOMMERZ, Gemini, ImgBB and Resend.
- Build and version the client and API independently. Verify that the deployed pair uses compatible contracts, environment settings and callback URLs.
- Load public configuration from environment variables. Keep database credentials, authentication secrets, OAuth secrets, private signing material and provider keys server-side. Do not expose them through browser bundles, logs or configuration examples.
- Support direct navigation and refresh on public and authorized private routes. Preserve active sessions on reload. Verify sign-in, authorization and payment callbacks over HTTPS in the deployment environment. Treat unexpected 404s, gateway timeouts and cross-origin failures as release blockers.

### S02 Public shell and navigation

| Screen | Behavior |
| --- | --- |
| P01 `/`, P02 `/packages`, P04 `/about`, P05 `/contact` | Responsive branded header links to Home, Catering Services, About Us and Contact. About explains the service and partners. Contact displays usable support and partner contact information. |
| P06 `/login`, P07 `/register` | Guests see Login and Register. Authenticated users see their image, dropdown, role dashboard and Logout. The small-screen menu exposes the same actions. |
| Shared footer | Logo, short description, quick links, About, Contact, Services, contact information, social links including X, copyright and a newsletter section. Keep enrolment inactive until email delivery is available. |
| P09 missing route, P10 `/unauthorized` | Custom 404 and access-denied pages include a home action without revealing protected information. |
| Dashboard shell | Distinct navigation per role, responsive sidebar, header, profile and full-width main area. Resolve session and role before rendering private data. |

### S03 Home

1. Use relevant hero imagery, a clear heading and explanation, a primary exploration action and a secondary partner action.
2. Request featured published packages from the backend. Use the shared S04 card, loading skeletons, empty feedback and an all-packages link.
3. Illustrate four steps from choosing a package and requesting service to manager confirmation and payment after delivery.
4. Display consistent category cards. Wedding, corporate, birthday, outdoor and family are examples. Selecting a category opens filtered results. Explain verified partners, choice of packages, transparent pricing, booking control and secure payments.
5. Display dynamic customer testimonials when available, a partner recruitment section, purposeful Motion transitions, smooth scrolling and hover feedback. Provide an entry point to FeastWeave Assistant.

### S04 Package discovery

The public catalogue (P02) and customer explorer (C02) share the [catalogue API](../engineering/api-contracts.md#catalogue).

- Show a responsive grid of published offers. Each card includes an image, package name, short description, category, price per guest, minimum guest count and View Details action.
- Apply name search, category and inclusive price bounds together on the server before pagination. Support ascending and descending numeric prices with a stable ID to break ties.
- Show the filtered total and page controls. Clearing filters returns to page one. A valid search with no matches shows a zero count and a reset action.

### S05 Package details

P03 `/packages/[id]` displays name, description, imagery, category, price per person, minimum guests, the full menu with names, descriptions, food categories and available item images, additional package information and public manager/business details. Book This Package leads customers to P08. Guests can authenticate and resume. Unpublished or missing offers cannot be booked. The UI estimate is informational.

## Identity and customer journey

### S06 Identity and sessions

Registration collects name, unique email, password and profile information. Validate required fields, password policy and uniqueness server-side, with inline feedback and success/error notices. Support Google signup and login plus email/password login. New identities start as Customer on both paths. Admin authorization is required for managers. Handle rejected credentials and cancelled social login, preserve valid sessions across refresh and revoke the session on logout. Use Better Auth for credential changes and verified identity updates.

### S07 Authorization and ownership

Every protected domain operation requires a Better Auth JWT. Express verifies it, establishes the current active user and enforces Customer, Catering Manager or Admin permissions. Enforce ownership on objects, aggregations and mutations even if a user changes a URL, an ID or a payload. An absent or invalid credential receives 401, a denied operation 403 and a resource outside the allowed scope an opaque 404. The [authorization matrix](business-rules.md#br01-identity-and-access) applies to all workspaces.

### S08 Customer workspace

| Screen | Data and actions |
| --- | --- |
| C01 `/dashboard/customer` | Show the customer’s total bookings, Pending requests, Confirmed bookings, Completed events, total paid and recent bookings with current statuses. Show next event and status distribution when data exists. |
| C02 `/dashboard/customer/packages` | Reuse S04, open package details and request service. |
| C03 `/dashboard/customer/bookings` | The customer’s bookings with package name, event date, guests, total, payment and booking statuses. Open details, cancel Pending, follow progress, access eligible checkout and payment history. |
| C04 `/dashboard/customer/bookings/[id]` | Original package and menu, event date and location, guest count, instructions, unit price, total, service timeline, payment information and valid actions only. |
| C05 `/dashboard/customer/payments` | Own payment history and outstanding completed bookings with links to details. |
| C06 `/dashboard/customer/profile` | Read and update own name, image, contact and basic account information. Route verified email changes through the identity provider. |

### S09 Booking requests

P08 `/book/[id]` accepts event type, event date, location, guest count, contact and special requirements. Reject invalid dates, incomplete forms, unavailable packages, stale terms and counts below the minimum. The API resolves the manager and customer, copies the current package and menu, calculates the total using the stored rate and creates a Pending booking. The customer cannot supply financial fields or a role. The acknowledgement shows the booking reference and total. Checkout remains unavailable until delivery.

### S10 Decisions and service progress

The customer can cancel a request while it is Pending. Only the assigned manager can accept or reject it. Acceptance creates a Confirmed event without payment. The only onward path is Confirmed → Preparation → In Progress → Completed. Record each transition and display it to the customer. Reject out-of-order, duplicate or stale changes without side effects. Completion requires delivered service and enables S16. Rejected and Cancelled requests remain available for history.

## Catering operations and oversight

### S11 Packages and embedded menus

A manager creates, reads, updates and removes their own packages. Collect name, description, catering category, package image, rate, minimum guests, included items and additional information. Show availability and the entire menu. Allow multiple embedded items during creation and editing, each with name, short description, food category and optional image. Support adding, changing and removing individual rows. Use one package write and no separate menu route. Rate and image changes apply only to future bookings. Preserve historical bookings when removing an offer.

### S12 Manager workspace

| Screen | Data and actions |
| --- | --- |
| M01 `/dashboard/manager` | Show package and request counts, confirmed events, completed events, revenue and completed events awaiting payment for this business. Distinguish money received from successful transaction count. Show S18 charts. |
| M02 `/dashboard/manager/packages` | Search the manager’s own packages and use the S11 editor to manage pricing, status and visibility. |
| M03 `/dashboard/manager/bookings` | Customer name, event type, date, location, guests, package, total and full detail with rate and menu. Decide availability under S10. No individual price edit. |
| M04 `/dashboard/manager/events` | Upcoming, ongoing and completed event groups with customer, location, date, guests, package and total. Advance the service only. |
| M05 `/dashboard/manager/payments` | Customer, amount, method, transaction status and detail. Received revenue, success count, outstanding total and completed bookings awaiting payment. |
| M06 `/dashboard/manager/profile` | View and edit personal information, business name, description, phone, address and business image. |

### S13 Account administration

- A01 `/dashboard/admin` shows registered customers, catering managers, packages, bookings, completed events and total revenue received plus S18 analytics.
- A02 `/dashboard/admin/managers` lists all managers. Authorize a manager, inspect details, activate or deactivate and open associated packages and bookings.
- A03 `/dashboard/admin/customers` lists customers, searches by name or email, displays account details and allows an authorized Admin to promote a customer to Manager or Admin. Record the actor and invalidate stale sessions. Never permit a role or access change that leaves no active Admin.

### S14 Catalogue moderation

- A04 `/dashboard/admin/packages` lists all businesses' packages with search, filters, full menu detail, corrective edits, visibility and removal of inappropriate or misleading entries. Retain original bookings.
- A05 `/dashboard/admin/categories` supports create, read, update and delete. Require name, description and image or icon. Show affected package counts before a destructive operation. Handle references according to BR02.

### S15 Booking oversight

A06 `/dashboard/admin/bookings` lists platform bookings, searches by customer name, filters by manager, event date, payment and booking state, and opens full details including payment information. Provide case handling for reported problems and suspicious activity with reason, actor, disposition and history. Never grant manual settlement. A07 `/dashboard/admin/transactions` provides S17 platform monitoring.

## Payments, reporting and shared features

### S16 Payments and settlement

Only the owning customer of a Completed booking with an outstanding balance and no unresolved attempt may start one full SSLCOMMERZ transaction. Create a unique ID and durable record. Verify all financial results at the server. Enforce [BR04](business-rules.md#br04-payment-and-recovery) during return, notification, retry and reconciliation. Reject any attempt to supply a price, partial amount, early payment or manual Paid update. Keep Paid and Refunded closed to further collection. Never charge on acceptance.

### S17 History and revenue

Show attempt history and transaction details to the customer and assigned manager and all records to Admin. Include transaction reference, linked booking, customer, manager where appropriate, amount, method, time and Pending, Paid, Failed or Refunded status. Display completed outstanding bookings even before any attempt exists. Distinguish revenue, successful count, pending payments and refunds. An unpaid booking after a failure remains identifiable as Awaiting Payment.

### S18 Analytics

Limit each MongoDB aggregation pipeline to records the current user may access. Count bookings per manager, group verified revenue by month, show booking-status distribution, rank popular packages, count completed bookings awaiting payment and compute platform totals for Admin. Use Recharts with text/table alternatives. The [metric definitions](business-rules.md#br05-reporting-and-feedback) and [aggregation design](../engineering/data-model.md#analytics) define dates and populations.

### S19 FeastWeave Assistant

Provide **FeastWeave Assistant** as a conversational frontend with generation progress and graceful errors. Accept event type, estimated guest count, budget and food preferences. Use Gemini through the server, find actual eligible packages, explain included items and prices, suggest combinations of included foods, answer service, booking and payment questions and link to valid offers. Ask for missing context or return no matches when appropriate. A model response cannot invent a price, change an included menu, confirm availability or place an order.

### S20 Reviews and communication

Acknowledge each booking request with its reference and fixed total. Notify the customer of acceptance or rejection, service progress and verified payment. Pair success and failure toasts with durable dashboard updates. After a completed booking is paid, the customer can submit a single review. Display testimonials only with permission to publish.

### S21 Experience and recovery

Validate all submitted forms in the client and again on the backend. Use field-level messages and prevent incomplete bookings. Display contextual skeletons or spinners for data, authentication, saving changes and payment verification. Include meaningful empty, success, API failure, unexpected error and recovery states. Keep important errors visible beyond toasts. Confirm destructive operations. Meet the [design system](../design/design-system.md) across phones, tablets and desktops, including charts, tables, forms and navigation.

### S22 Extensions

These features can ship independently after their [dependencies](../delivery/implementation-plan.md#extension-dependencies) are in place. Each uses the same ownership, privacy, accessibility and failure-handling rules as the core product.

| Feature | Expected behavior |
| --- | --- |
| Summary PDF | Owning customer downloads an accepted booking's frozen summary with current payment status. |
| Email | Send one email to the owner for each request acknowledgement, manager decision and verified payment. |
| C07 `/dashboard/customer/wishlist` | Save and remove packages privately, revisit saved items, handle unavailable offers. |
| M07 `/dashboard/manager/calendar` | Display own upcoming confirmed events by date with a link to the same event detail. |
