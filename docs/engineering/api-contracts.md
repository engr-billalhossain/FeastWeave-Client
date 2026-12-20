# HTTP API contracts

These proposed contracts define how the [web client and Express API](architecture.md) exchange data. JSON examples illustrate payloads. Apply the [access matrix](../product/business-rules.md#br01-identity-and-access) to every protected operation.

## Common protocol

- Domain base `/api/v1` over HTTPS. Paths below are relative to it except Better Auth. `:id` is a path parameter. Use JSON for domain requests and responses, multipart for image uploads and provider-defined forms for gateway callbacks.
- Public reads expose published fields only. For protected routes send `Authorization: Bearer <Better Auth JWT>`. The API resolves current access and scopes objects in MongoDB. C means Customer, M means assigned Catering Manager and A means Admin. “Own” includes every nested item, search result, count and aggregate. Broad Admin access is limited to the operations listed here.
- Success uses `data` and optional `meta`. A paginated list includes `page`, `pageSize`, `total` and `totalPages` after filtering. Proposed defaults are page 1, size 12, maximum 50. Enforce an allowlist of scalar filters and sort keys. Apply a stable ID tie-breaker. A valid empty result gives 200 with an empty array.
- IDs are opaque strings, instants are ISO 8601 UTC, event dates are local `YYYY-MM-DD` and monetary fields ending in `Minor` are integer BDT minor units. Convert user-entered prices at the form boundary. Use exact decimal strings for provider integration.
- Reject unknown write fields, invalid identifiers, malformed numbers and nested query operators. Server-supplied identity, role, price snapshots, payment status and timestamps cannot be set in ordinary user payloads. A validated catalogue rate is allowed only in package administration, subject to manager ownership or an audited Admin correction.
- Send `Idempotency-Key` for booking creation and checkout. Bind it to principal, operation, target and a normalized input digest. Same intent returns the existing result. Different input under the same key returns 409. For changes to profiles, packages, categories, roles, cases and booking stages, supply the current version via `If-Match` with a quoted version number. Return updated version on success, 428 if absent and 412 if stale.
- Domain status codes include 200 read/update, 201 created, 202 verification pending, 204 removal, 400 malformed, 401 invalid identity, 403 disallowed operation, 404 missing or outside scope, 409 business conflict, 413 oversized body, 422 field errors, 429 rate limit and 503 unavailable dependency. Unknown server failures return a safe 500 with a request ID.

Example validation response, HTTP 422

```json
{
  "error": {
    "code": "GUEST_MINIMUM",
    "message": "This package requires at least 100 guests.",
    "fields": { "guestCount": ["Enter 100 or more."] },
    "requestId": "req-example"
  }
}
```

## Service health

Public `GET /api/v1/health` returns HTTP 200 with `{"data":{"status":"ok"}}` and `Cache-Control: no-store`. The unversioned `GET /health` alias supports infrastructure probes. This check confirms that the API can serve requests. It does not test database or integration readiness. The `X-Request-Id` response header identifies the corresponding request log entry.

Public `GET /api/v1/ready` returns the same uncached success body after a MongoDB ping. It returns HTTP 503 with error code `NOT_READY` when the development API has no database or the ping fails. A configured API checks [validators and indexes](data-model.md#setup-and-verification) before opening its port.

## Identity and profiles

Express mounts [Better Auth](https://better-auth.com/docs/integrations/express) under `/api/auth`. The Next.js rewrite keeps browser requests same-origin. Configure `CLIENT_ORIGIN` and, if needed, `BETTER_AUTH_URL` with the exact public origin. Use HTTPS in production. In Google Cloud, register the Web application callback `http://localhost:3000/api/auth/callback/google` or its production HTTPS equivalent. Set both Google credentials on Express. See [Google provider configuration](https://better-auth.com/docs/authentication/google).

| Endpoint under `/api/auth` | Contract |
| --- | --- |
| POST `/sign-up/email` | Name of 2–80 characters after trimming, normalized email and password of 8–128 characters. Creates the identity and starts a session. |
| POST `/sign-in/email` | Email and password. Both email endpoints accept an optional boolean `rememberMe`. |
| POST `/request-password-reset` | Send only `email`. Known and unknown addresses get the same response. Allow three requests per normalized address per 15 minutes per server instance. Missing email configuration returns 503. |
| POST `/reset-password` | Send `token` and `newPassword` of 8–128 characters. Better Auth consumes the token once, revokes all sessions and changes the password. An expired or used link returns `INVALID_TOKEN`. |
| POST `/send-verification-email` | Send the signed-in account's own `email`. Requires Resend. |
| POST `/change-email` | Verified Customer or Manager supplies `newEmail`. Approve at the existing address, then verify the replacement. |
| POST `/confirm-email` | Submit only `token` from the verification link fragment after explicit confirmation. The API forwards it internally to Better Auth. |
| POST `/sign-in/social` | Google provider, same-origin `callbackURL` and `errorCallbackURL` for Login or Register. |
| GET `/callback/google` | Better Auth verifies the flow and redirects to the approved destination. |
| GET `/get-session` | Null or a display identity including emailVerified, session expiration and current profile role. Inactive and missing profiles cannot access the dashboard. |
| POST `/sign-out` | Revoke the database session and expire its cookie. |
| GET `/token`, GET `/jwks` | [JWT plugin](https://better-auth.com/docs/plugins/jwt) for a five-minute API token with session ID, authorization version, user subject and audience `feastweave-api`, plus public verification keys. |

Send JSON from the configured client origin for POST requests. Unknown fields, including role and activation settings, are rejected before reaching provider handlers. The profile creation hook assigns Customer for both providers. Cookies are HttpOnly, SameSite=Lax and secure in production. They persist for seven days by default and renew after a day of use. Responses use `private, no-store`. Expose only approved error messages to users.

Resend emails link to `CLIENT_ORIGIN/reset-password#token=…`. The browser reads the fragment and submits the token only in the reset POST body. Better Auth stores a hashed verification identifier and enforces a 30-minute lifetime. The server chooses the destination.

Express protects `GET` and `PATCH /me`, `PATCH /me/business`, `POST /media`, the [package management routes](#package-management), scoped booking and payment reads, `GET /notifications`, `PATCH /notifications/:id/read`, and every `/admin/*` endpoint. Admin handlers require a valid token for an active Admin profile; UI visibility is not an authorization boundary.

The API checks an EdDSA signature against Better Auth’s public JWKS. The issuer is `BETTER_AUTH_URL` or, when unset, `CLIENT_ORIGIN`. The subject must identify the user who owns the unexpired session in `sid`. The API compares `authorizationVersion` with the current profile and reads the role and active state from that profile on every request. Missing credentials, expired tokens, revoked sessions and stale versions return 401. A disabled account, missing profile or disallowed role returns 403. A missing or out-of-scope resource returns 404.

The dashboard requests a JWT with the same-origin session cookie, then sends only the bearer token to `GET /me`. It can renew and retry that read once after a 401. A session or API outage keeps dashboard content hidden and offers a retry.

| Method and path | Access | Input → result |
| --- | --- | --- |
| `GET /me` | C, M, A | `user` with ID, name, email and image, plus `profileId`, `role`, `active`, `version`, phone and address, and an assigned manager’s business summary (`id`, `version`, name, description, phone, address and image) or null. |
| `PATCH /me` | C, M own | Expected profile version plus name, phone, address and optional `imageId` → validated profile. Use an owned avatar ID to replace the photo, null to remove it or omit it to keep it. Display fields in the Better Auth user record and the profile update commit together. |
| `PATCH /me/business` | M own | Expected business version plus name, description, phone, address and optional owned business `imageId` → updated business. Null clears the image; omission keeps it. |
| `POST /media` | C, M, A | Multipart `file` and `purpose` → 201 with `data: { id, url, width, height }`. C can upload `avatar`. M can upload `avatar`, `package`, `item` or `business`. A can upload `category`. |
| `GET /notifications` | Authenticated owner | Page and optional unread filter → newest-first `data` entries with `id`, `bookingId`, `type`, `summary`, `createdAt` and nullable `readAt`, plus page metadata. Unfiltered pages include `meta.unreadTotal` for the notification badge. |
| `PATCH /notifications/:id/read` | Authenticated recipient, including Admin | Empty body → `data: { id, readAt }`. Repeated requests preserve the first `readAt` timestamp. |

Upload one still JPEG, PNG or WebP of up to 10 MiB and 40 million pixels per request. The server accepts up to 24 requests per active profile per minute per instance, strips metadata and publishes WebP through ImgBB. The server checks ownership and purpose again when attaching a photo. A package may share a photo with its dishes. Oversized uploads return 413, invalid images 422, rate-limited requests 429, provider failures 502 and missing ImgBB configuration 503.

## Catalogue

The homepage loads `GET /packages?featured=true&pageSize=3`, `GET /categories` and `GET /testimonials` independently. Visitors can retry a failed request without reloading the other sections. The [client schemas](../../src/lib/catalogue.ts) validate these responses and the detail view.

Active categories are ordered by accepted bookings across all dates, then by category ID. Confirmed, Preparation, In Progress and Completed count toward the ordering. The API returns no booking records or counts with categories. The first five link to the catalogue by `categoryId`.

Public lists, featured results, detail links and new bookings require an available, public, unblocked and unarchived offer, an active category and an authorized business assigned to an active manager. The `category` field contains `id` and `name`. The `cover` field holds an HTTPS URL or `null`. Details include the public business name and description, package images and embedded menu rows.

Testimonials expose only `id`, `feedback` and `rating` for up to three recent, approved reviews with publication consent. Each review must match the customer and package of a completed, paid booking. Development profiles are excluded. The homepage omits the section for an empty list.

| Method and path | Access | Input → result |
| --- | --- | --- |
| `GET /categories` | Public | Ranked active categories with `id`, `name`, `slug`, `description`, `icon` and an HTTPS `image` URL or null. |
| `GET /categories/:key` | Public | Same fields for one active category by ID or slug. A missing or hidden category returns 404. |
| `GET /packages` | Public | `q`, `categoryId`, `minPriceMinor`, `maxPriceMinor`, `sort`, `featured`, `page`, `pageSize` → published cards and filtered total. |
| `GET /packages/:id` | Public | Public offer, revision, full menu, additional info, public business and unit/minimum values. Hidden or unavailable → 404. |
| `GET /testimonials` | Public | Bounded public review projection, or an empty list. |

**Search example** — `GET /packages?q=feast&categoryId=672400000000000000000001&minPriceMinor=30000&maxPriceMinor=50000&sort=priceAsc&page=2&pageSize=12`. Apply the filters before using `priceAsc` or `priceDesc` and pagination. Reject inverted ranges and unsupported sorts. Cards carry ID, name, summary, cover, category, unitPriceMinor, currency and minGuests. Render a detail link from the ID.

### Package management

| Method and path | Access | Input and result |
| --- | --- | --- |
| `GET /management/packages` | M own, A all | Filter by `q`, `categoryId`, `visibility`, `available`, `featured` and `archived`. Use `page` and `pageSize` for pagination. Only Admin can filter by `managerId`. |
| `GET /management/packages/:id` | M own, A | Current offer with embedded menu, availability, moderation, version and `ETag`. |
| `POST /management/packages` | M | Create an offer for the manager's authorized business. Returns 201 with `Location` and `ETag`. |
| `PATCH /management/packages/:id` | M own | Send changed fields with `If-Match`. Returns the validated offer and new version. |
| `DELETE /management/packages/:id` | M own | Send `If-Match` and an empty body. Returns 204 and archives the package. |

For example, the following JSON offers lunch for BDT 500.25 per person. Replace the category and media IDs with existing records.

```json
{
  "name": "Garden lunch",
  "description": "Buffet service for outdoor receptions",
  "categoryId": "672400000000000000000001",
  "imageIds": ["672400000000000000000002"],
  "unitPriceMinor": 50025,
  "minGuests": 10,
  "menu": [
    { "name": "Pulao", "description": "Seasonal vegetables", "foodCategory": "Main" }
  ],
  "additionalInfo": "Serving utensils included",
  "available": true,
  "visibility": "Public"
}
```

- Choose an active category and 1–12 distinct media IDs. The first image is the cover. Every image, including an optional menu `imageId`, must belong to the manager and have a usable HTTPS delivery URL. The package API accepts media IDs only. Management reads include `cover`, ordered `images` and each menu row’s `image` for previews.
- Send positive integers for `unitPriceMinor` and `minGuests`. The minimum total must fit in a safe JSON integer. The server sets BDT, ownership, moderation and featured status.
- `available` defaults to true, `visibility` to `Hidden` and `additionalInfo` to an empty string. Set `available` to false to pause an offer without changing its visibility. A manager cannot override a moderation block.
- Send 1–100 complete menu rows. A patch that includes `menu` replaces the array. Keep each existing `itemId` once for rows you retain, omit it for new rows and leave removed rows out. Omitting a row's `imageId` clears its photo. There is no independent menu endpoint.
- Copy the quoted version from `ETag` into `If-Match`. A missing version returns 428 and a stale one returns 412. Archival removes the offer from current reads and prevents further edits. Use `archived=true` on the management list to inspect archived offers. Existing bookings retain their original prices, menus and media references.

Admins read management packages across businesses. Use `PATCH /admin/packages/:id/moderation` for reasoned corrections, visibility, blocking, archival or featured selection. A `correction` contains `name`, `description`, `additionalInfo` and the entire `menu` with each original `itemId` in order, name, description and foodCategory. Historical bookings retain their terms.

## Booking and event operations

| Method and path | Access | Input → result |
| --- | --- | --- |
| `POST /bookings` | C | Valid event, package and revision plus creation key → 201 original terms and statuses. |
| `GET /bookings` | C own, M assigned, A all | Page, search, eventDate, bookingStatus and paymentStatus. Customer search matches their own package name, event type or booking reference. Use `awaitingPayment=true` for completed balances in Pending or Failed. Managers can choose `view=requests`, `view=events` or `view=calendar` and search customer, reference or package. Admin manager filtering uses `/admin/bookings`. |
| `GET /bookings/:id` | C own, M assigned, A | Snapshot, event, authorized customer details, progress, payment summary, version and available actions. Customer responses also include `reviewSubmitted`; other roles do not receive it. A manager receives only bookings assigned to their authenticated manager identity. |
| `POST /bookings/:id/cancel` | C own | Expected version, Pending only → Cancelled. |
| `POST /bookings/:id/decision` | M assigned | `If-Match` current version and `{ "decision": "accept" | "reject" }` → Confirmed or Rejected from Pending. |
| `POST /bookings/:id/progress` | M assigned | `If-Match` current version and `{ "nextStatus": "Preparation" | "In Progress" | "Completed" }` → updated timeline. |

Decision and progress writes compare booking ID, authenticated ownership, prior status and exact version atomically. Return 404 outside the caller’s scope, 409 for an invalid transition and 412 for a stale version on an otherwise valid transition. Progress accepts `nextStatus` or the existing `stage` key, one at a time. Starting service requires the Dhaka event date to have arrived. Completion preserves payment state. New requests validate the contact number and a total of BDT 10 through 500,000 before accepting the booking.
| `POST /bookings/:id/reviews` | C own | `{ rating, feedback, publishConsent }`, for a Completed and Paid booking; rating is an integer 1–5 and trimmed feedback is 1–2,000 characters → 201 once per booking. |

Persist a notification in the same database transaction as each successful booking submission, manager acceptance or rejection, service progress transition, and verified payment. Deliver it to the booking customer, with payment receipts also visible to the assigned manager. Use a stable event key per recipient and event so retries cannot duplicate notices; never create a payment notice from an unverified browser return. Notification reads are recipient-scoped and idempotent.

Example booking request

```json
{
  "packageId": "pkg-example",
  "packageVersion": 7,
  "eventType": "Wedding",
  "eventDate": "2027-04-18",
  "guestCount": 100,
  "venue": "Example Hall, Dhaka",
  "contact": "+8801700000000",
  "specialRequirements": "Label vegetarian dishes."
}
```

Example creation response, abbreviated

```json
{
  "data": {
    "id": "booking-example",
    "version": 1,
    "bookingStatus": "Pending",
    "paymentStatus": "Pending",
    "snapshot": { "currency": "BDT", "unitPriceMinor": 50000, "totalMinor": 5000000 },
    "guestCount": 100,
    "canPay": false,
    "actions": ["cancel"]
  }
}
```

A revision mismatch returns 409 `OFFER_CHANGED` with a safe instruction to review current terms. A disabled offer is unavailable. Recompute action eligibility before every mutation.

## Payment operations

| Method and path | Access | Input → result |
| --- | --- | --- |
| `POST /bookings/:id/checkout` | C own | Empty body and idempotency key → 201 attempt reference and allowlisted hosted URL or 202 if still resolving. No amount input. |
| `GET /payments` | C own, M assigned, A all | Merchant or provider reference search, exact FW booking reference, booking ID, status, date interval and page → scoped attempts with party names, method, amount, reference, status and timestamps. |
| `GET /payments/:id` | C own, M assigned, A | One transaction, linked booking, verification state, failure or refund information as applicable. |
| `GET /payments/summary` | M own, A all | Verified gross, refunds, successful settlement count and completed unpaid balances. |
| `GET /bookings?awaitingPayment=true` | C own, M assigned, A | Completed with Pending or Failed, including zero attempts. Detail returns availability of retry. |
| `POST /payments/sslcommerz/ipn` | Gateway notification | Provider form → independent transaction query/validation and atomic state update. Acknowledge only after persistence. |
| `POST /payments/sslcommerz/success`, `/failure`, `/cancel` | Gateway browser return | Validate/query provider state where possible, then 303 to a fixed client result page. Posted status/amount/URLs are never trusted. |

1. Authenticate an active Customer and enforce ownership, Completed service, unpaid state, no open attempt and no prior settlement. Return 409 if an attempt already reserves the booking. Reserve the stored full amount and a unique merchant ID atomically before making the provider request. Reject amounts outside the provider's documented BDT limits. The client cannot supply an amount or return URL.
2. Initialize the hosted checkout using server-only sandbox credentials and fixed API callback URLs. Allow only the environment-specific SSLCOMMERZ HTTPS hostname in the returned redirect. Keep an unresolved reservation if the provider request times out; never initialize a second provider session for that attempt automatically.
3. Treat browser returns and IPN fields as untrusted notifications. Correlate `tran_id` to the stored attempt and environment. For success, call the official validation API with `val_id` and verify its status, returned validation ID, exact merchant transaction ID, amount in BDT minor units, BDT currency, provider reference and risk level. For failure/cancellation, use the official transaction query and check the same stored transaction, amount and currency plus a terminal provider status. If the evidence is absent, conflicting, risky or unavailable, keep the attempt open and reconcile later.
4. Apply results and booking payment summaries in one MongoDB transaction with version compare-and-set. Matching duplicate IPN/returns are no-ops; only verified success sets Paid and creates one receipt notice. A return handler redirects only to a fixed client route. The authenticated result page reads the current scoped transaction and never trusts the return URL's outcome.
5. A bounded worker queries due open attempts by merchant transaction ID, then repeats the official validation flow before applying any result. It never releases a reservation because a customer closed a tab or because a local timer expired.

Provider references include [hosted checkout](https://developer.sslcommerz.com/index.html), [IPN](https://sandbox.sslcommerz.com/doc/v4/ipn.html), [validation](https://sandbox.sslcommerz.com/doc/v4/order-validation.html) and [order lookup](https://sandbox.sslcommerz.com/doc/v4/order-query.html). Confirm the selected account's required payer and product fields, callback configuration and limits before implementing the adapter.

## Administration and reporting

| Method and path | Access | Input → result |
| --- | --- | --- |
| `GET /admin/users` and `GET /admin/users/:id` | A | Filter by role, normalized name/email search, active state and page → safe account details and associated business counts. |
| `POST /admin/users/:id/promotions` | A | Target role (`Customer`, `Manager`, or `Admin`), reason and current `If-Match`; Manager also requires business information → updated role and expired previous sessions. Open commitments or unsettled balances block role changes. |
| `GET /admin/managers` | A | Name/email search, active state and page → manager account, business authorization and associated counts. |
| `PATCH /admin/managers/:id/access` | A | At least one of `active` or `authorized`, reason and current `If-Match` → updated manager access/business authorization. Deactivation is rejected while open bookings remain. |
| `PATCH /admin/packages/:id/moderation` | A | One or more of `visibility`, `moderation`, `correction`, `featured` or `archived: true`, reason and current `If-Match` → moderated package. Archive preserves historical snapshots. |
| `GET /admin/bookings` | A | Customer, reference or package search, manager ID, event date, booking state, payment state, awaitingPayment and page → platform booking records. |
| `GET /admin/categories` and `GET /admin/categories/:id` | A | All categories in normalized name order or one category, including hidden records. Adds `active`, `imageId`, `packageCount`, `version`, `createdAt` and `updatedAt` to the public fields. |
| `POST /admin/categories` | A | [Category input](#category-management) → 201 category with a Location header. |
| `PATCH /admin/categories/:id` and `DELETE /admin/categories/:id` | A | Versioned partial edit → 200 category. Versioned deletion → 204. Unarchived packages block deletion with 409. |
| `GET /admin/issues` and `POST /admin/bookings/:id/issues` | A | Filter cases by booking or state, or open a case with type and reason. |
| `PATCH /admin/issues/:id` | A | Case stage, notes, resolution and current `If-Match` → recorded disposition and history. No booking-state or settlement override. |
| `GET /analytics/overview` | C, M, A scoped | Booking totals, monthly activity, financial summary, status counts and up to five recent requests. Customers get their next event. Managers and Admin get popular packages. Admin also gets platform totals and bookings per manager. |
| `GET /analytics/payments` | C, M, A scoped | Financial summary with the same dates and ownership rules, independent of transaction search and pagination. |

Every successful privileged mutation writes its audit record in the same MongoDB transaction as the state change, with actor, reason, resource and request ID. Admin role/access writes serialize on a shared guard record before counting active administrators; a change that would remove the last active Admin fails with 409 `LAST_ACTIVE_ADMIN`. Payment APIs expose only provider-verified state and have no Admin settlement mutation.

### Dashboard analytics

Both endpoints accept only optional `dateFrom` and `dateTo` in `YYYY-MM-DD` format. Each is inclusive in Asia/Dhaka. An omitted limit is open. The default covers all time. Reversed, invalid, duplicate or unknown filters, including caller-supplied role and owner IDs, return 422. Both endpoints use the active profile and return private, uncached data.

```http
GET /api/v1/analytics/overview?dateFrom=2026-01-01&dateTo=2026-02-28
Authorization: Bearer <JWT>
```

| Response fields under `data` | Meaning |
| --- | --- |
| `userId`, `scope`, `dateFrom`, `dateTo`, `currency`, `timeZone` | Authenticated user, Customer / Manager / Admin, requested dates or null, BDT and Asia/Dhaka. The client checks identity, scope and interval before display. |
| `grossReceivedMinor`, `refundedMinor`, `netMinor`, `successfulCount` | Gross paid or received, verified reversals, gross less reversals, and distinct verified settlements. **Refunded payments stay in gross and the successful count.** A full refund reduces net only in its reversal month. Money is serialized as integer strings in BDT minor units, including negative net values. |
| `outstandingCount`, `outstandingMinor` | Currently unpaid completed bookings requested in the interval and their full snapshot balance. Includes no-attempt and failed-attempt bookings. |
| `bookingCount`, `statusCounts`, `recent` | Overview only. All requests created in the interval, current counts for all seven states, and the five newest references with package, event date and both statuses. |
| `monthly` | Overview only. Ascending `YYYY-MM` rows with booking count, success count, gross, refunds and net. Zero-fill gaps for intervals of up to 120 months. Wider ranges include every active month. A completely empty period returns zero totals and empty lists. |
| `nextEvent` | Customer only. The earliest upcoming accepted event in the request cohort, or null. |
| `packageCount`, `popularPackages` | Manager and Admin only. Current non-archived package count and up to five historically popular offers by accepted bookings in the interval. |
| `customerCount`, `managerCount`, `byManager` | Admin only. Current registered profile counts and each participating manager's booking count for the interval. Both rankings return `id`, snapshot `name` and `count`. |

`GET /analytics/payments` returns the first three rows of fields. See the [aggregation definitions](data-model.md#analytics) and the [T25 expected values](../delivery/test-plan.md#reference-dataset-for-t25).

### Category management

Send JSON to `POST /api/v1/admin/categories` with an active Admin's bearer token. This example also works with an empty media library.

```json
{
  "name": "Garden dinner",
  "slug": "garden-dinner",
  "description": "Outdoor menus for an evening reception.",
  "icon": "trees",
  "active": true
}
```

- Require a name of 1–160 characters and a description of 1–1,000 characters. Names use NFKC, collapsed whitespace and case-insensitive uniqueness. Slugs are lowercase Unicode words separated by single hyphens, up to 160 characters. Reserve 24 hexadecimal digits for IDs. Omitting the slug on creation generates it from the name. Renaming leaves it unchanged unless the edit includes a slug. Duplicate names or slugs, including hidden ones, return 409 `DUPLICATE_CATEGORY`.
- Supply at least one of `icon` or `imageId`. Use `null` to clear either field on an edit. Icons are `utensils`, `soup`, `cake`, `heart`, `briefcase-business`, `trees`, `users`, `chef-hat`, `coffee`, `cooking-pot`, `party-popper` and `leaf`. A new image reference must identify an existing media record owned by the acting admin with a usable HTTPS URL. Upload a new category photo with `POST /media` using purpose `category`.
- Visibility uses `active`, which defaults to true. Setting it to false removes the category and its packages from discovery. The admin count includes every unarchived package, even hidden or blocked ones. Reassign or archive them before retrying a 409 `CATEGORY_IN_USE`.
- Single admin records return a quoted version in `ETag`. Send that value as `If-Match` for edits and deletion. A missing version returns 428, a malformed version returns 400 and a stale one returns 412. Send only changed fields for a partial edit and no body for deletion. The server records a successful mutation and its audit entry in one transaction.

## FeastWeave Assistant

`POST /assistant/messages` accepts JSON up to 8 KiB with a message (1–700 characters) and optional event type (1–80 characters), guest count (1–100,000), total `budgetMinor` and food preferences (up to 240 characters). The public endpoint is limited to 12 requests per client IP per minute. Ask for event type, guest count and budget when missing.

The server queries only currently published packages that are available, approved, managed by an active Manager with an authorized business, and in an active category. It checks minimum guests, total budget and exact published menu wording for food preferences, then calculates totals using integer minor currency units before calling Gemini. Gemini receives bounded public catalogue context and deterministic compatibility results, never the chat text, account data or credentials. Its structured output may select only supplied package IDs; the server validates every ID and generates the response text and cards from MongoDB data. Prices and menu references must remain the stored values. Return `answer`, `clarification` or `noMatches`. No-match responses explain whether the catalogue, minimum guest count, total budget or published menu preferences prevented a recommendation. Every response clarifies that a manager must confirm event-date availability.

Invalid input → 422, oversized body → 413, throttling → 429 and missing catalogue or unusable Gemini response → 503 with a safe error and retry guidance. Never pass account documents, private prompts or user-entered messages to Gemini; do not log chat content.

## Publication and saved items

| Method and path | Access and behavior |
| --- | --- |
| `GET /reviews?page=1` | Admin sees consented submissions for paid, completed events. Manager sees only published feedback from assigned events. Customer identity and contact fields stay private. |
| `PATCH /reviews/:id` | Admin supplies `If-Match`, a `published` boolean and a reason of 3–1,000 characters. The API rechecks eligibility, writes the decision and records the actor. |
| `GET /me/wishlist/:packageId` | Customer checks whether the package is saved. The list endpoint returns a package ID and either a public card or null for an unavailable item. |

## Extensions

The [extensions](../product/requirements.md#s22-extensions) have separate delivery status.

| Interface | Contract |
| --- | --- |
| Booking print view | Available after acceptance from the owning customer's detail page. Use the browser print dialog to save a PDF. The optional server PDF endpoint is deferred. |
| `GET /me/wishlist`, `PUT /me/wishlist/:packageId`, `DELETE /me/wishlist/:packageId` | C owner. List, idempotent save of available offers and idempotent removal. |
| `GET /bookings?view=calendar&from=…&to=…` | M assigned, bounded local date range, upcoming confirmed events. |
| Booking email | Deferred. The installed service delivers persistent booking notices in the application and supports transactional account email through Resend. |

About and Contact can link to existing support channels. Show a message delivery confirmation only after a connected service accepts the enquiry. The newsletter section has no subscription endpoint in the initial release.
