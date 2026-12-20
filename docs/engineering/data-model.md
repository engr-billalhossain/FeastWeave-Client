# MongoDB data model

The catalogue describes what customers can book today. Each booking preserves the terms they accepted. Payment attempts record the outcome of each checkout. Keeping these records separate lets managers change their offers without rewriting a customer's history.

Use the [business rules](../product/business-rules.md) for permitted state changes and the [API contracts](api-contracts.md) for request and response formats.

The [Express server](https://github.com/engr-billalhossain/FeastWeave-Server/tree/main/src/db) owns the official MongoDB Node.js driver, a shared connection pool and all domain writes. Next.js calls Express. This storage layer provides repositories for bookings, reviews and payment attempts. [Better Auth](api-contracts.md#identity-and-profiles) shares the MongoDB connection. The payment service verifies provider results and periodically reconciles open attempts within the configured merchant environment.

## Setup and verification

Run the following commands in **FeastWeave Server** after installing dependencies. Set the two private variables in the server's ignored `.env` file. This example assumes a running MongoDB replica set named `rs0`.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/?replicaSet=rs0
MONGODB_DB=feastweave_dev
```

```sh
npm run db:setup
npm run db:seed
npm run dev
```

- `db:setup` creates missing domain collections, applies strict validators to existing ones and builds their indexes. It fills missing package availability flags while preserving explicit pauses. Run setup before starting the updated API. The API checks these definitions before listening. Its runtime account needs collection and index metadata access. Keep schema modification and validation bypass permissions out of the runtime account.
- `db:seed` includes setup. It accepts only development or test mode and names ending in `_dev`, `_development` or `_test`. It uses stable IDs and `$setOnInsert` in a transaction, so reruns keep local edits and historical terms. The [T25 dataset](../delivery/test-plan.md#reference-dataset-for-t25) has seven bookings and four attempts. Expect BDT 58,000 gross, BDT 8,000 refunded and BDT 22,000 outstanding. Profiles use fictional IDs such as `dev:M1`. Media URLs are placeholders. No sign-in accounts or external charges are created.
- `npm test` runs the server's offline checks. `npm run test:db` uses a temporary replica set independent of the configured database. It covers repeated setup and seed, adapter isolation, invalid writes, snapshot preservation, concurrent state changes, transaction rollback and payment races. The first run downloads a MongoDB binary unless `MONGOMS_SYSTEM_BINARY` names a local executable.
- Production requires both variables. In development, omitting both leaves [HTTP liveness](api-contracts.md#service-health) available and database readiness at HTTP 503. A configured deployment needs a replica set or a sharded cluster. Keep these collections unsharded so the specified unique keys are available.

**Deployment and rollback.** Back up the database and record existing validators and indexes. Check for malformed historical records and duplicate keys before applying changes. `collMod` applies validators to later writes. Setup adds a slug and null image reference to legacy icon-only categories before creating the unique slug index. If a derived slug is invalid or already taken, setup uses an ID-based slug. Repeated setup preserves existing slugs. Resolve conflicting indexes separately. Test changes on a restored copy, run setup with a migration account, then start the matching API build and verify `GET /api/v1/ready`. On failure, pause writes, restore compatible validator and index definitions with the prior server version and reconcile any new settlements before reopening checkout. Preserve the ledger and unresolved attempts.

## Relationships

```mermaid
erDiagram
    AUTH_USER ||--o| PROFILE : identifies
    PROFILE ||--o| BUSINESS : manages
    PROFILE ||--o{ MEDIA : owns
    BUSINESS ||--o{ PACKAGE : publishes
    CATEGORY ||--o{ PACKAGE : groups
    PACKAGE ||--|{ MENU_ITEM : embeds
    PROFILE ||--o{ BOOKING : requests
    BUSINESS ||--o{ BOOKING : serves
    PACKAGE ||--o{ BOOKING : supplies
    BOOKING ||--|| SNAPSHOT : embeds
    BOOKING ||--o{ TRANSACTION : tracks
    BOOKING ||--o| REVIEW : receives
    BOOKING ||--o{ NOTIFICATION : generates
    PROFILE ||--o{ NOTIFICATION : receives
    PROFILE o|--o{ AUDIT_LOG : acts
```

`MENU_ITEM` and `SNAPSHOT` live in their parent documents. A transaction represents one checkout attempt. Audit logs refer to a resource by type and ID. A null actor identifies a service. Authorization and historical queries use stable IDs, so changing a name or archiving an offer keeps its original bookings accessible.

## Data conventions

- Domain IDs and references use BSON ObjectId. Convert them to hexadecimal strings in HTTP responses. The one identity boundary is `profiles.userId`, which stores the opaque string returned as Better Auth's `user.id`. Each domain role refers to a profile ID.
- Persist instants as UTC BSON dates. The event date is a validated local `YYYY-MM-DD` with `Asia/Dhaka`. New requests use the future-day rule. Starting service requires the event date to have arrived.
- Money uses BSON 64-bit integers in BDT minor units. Domain collection handles enable `useBigInt64`, and the server multiplies with JavaScript `bigint`. Rates and totals must be positive and at most `Number.MAX_SAFE_INTEGER`. Serialize them as integer minor units at the API boundary. The API checks a BDT 10 to 500,000 total at booking and checkout. Reconfirm merchant-specific limits before enabling live payments.
- `models.ts` defines document types. `validators.ts` combines strict BSON schemas with [cross-field checks](https://www.mongodb.com/docs/manual/core/schema-validation/specify-query-expression-rules/). `schema.ts` defines the exact index keys and ordering. MongoDB checks one document at a time. Repositories resolve references, check ownership and group related writes in a transaction.

## Identity and catalogue

The [Better Auth MongoDB adapter](https://better-auth.com/docs/adapters/mongo) owns its models, field types and indexes. Express passes `mongodbAdapter(db, { client: db.client })` the same connected database with default BSON options. A user creation hook inserts a Customer profile once using `$setOnInsert`. Subsequent sign-ins read the current active profile by user ID. Setup and seed target only named domain collections. They never define or populate `user`, `session`, `account`, `verification`, `jwks` or plugin collections. Verify adapter indexes when enabling authentication.

The directory projects a restricted display identity from the installed Mongo adapter. The identity helper writes only display fields and session expiry in domain transactions. Upgrading the adapter requires retesting the BSON references. Better Auth retains credential and verified-address handling.

Each new booking also updates an optional `lastBookingId` on both profiles in the same transaction. This causes a conflicting role change to retry against current commitments. It adds two small writes to booking creation. The optional review `version` defaults to 1 for earlier records. Publication requires consent and a matching completed, paid booking. The private `savedPackages` collection has a unique customer/package pair and supports newest-first pagination. Archival leaves removable references without exposing hidden menu details.

| Collection | Role and integrity rules | Indexes and access paths |
| --- | --- | --- |
| `profiles` | Stores role, active state, authorization version and record version separately from credentials | Unique userId. Role + active |
| `businesses` | One manager per business. Name, contact, image, authorization and authorizing admin | Unique managerId. Authorized + name |
| `categories` | Name, slug, description, active flag and at least one of icon or media imageId. Derive normalizedName with NFKC normalization, trimmed and collapsed whitespace and lowercase | Unique normalizedName. Unique slug. Active + name |
| `media` | Owner-bound versioned image reference | Unique publicId + version. Owner + creation time |
| `packages` | Business, manager, category, price, minimum, cover images, menu and independent availability, visibility, moderation, featured and archive fields | Business or manager + archive + update time. Category + archive. Partial indexes on public offers for price with or without category, normalized name and featured listings |

Each package contains 1–12 distinct image IDs and 1–100 menu rows. A row has an item ID unique within that menu, name, description, food category and nullable image ID. Bounded embedding makes a menu and its revision available in one read. Images remain references to versioned media.

The public index filter is `visibility: "Public"`, `moderation: "Allowed"` and `archivedAt: null`. Public queries and new bookings also require `available: true`, an active manager, their authorized business and an active category. Price indexes end in `_id` to break ties in both directions. Normalized name indexes support prefix queries. Measure substring searches separately.

Package edits and archival match the owning manager, business, current version and null archive time. Each write commits with its audit entry. Assigning a package to a category changes the category's internal `lastAssignmentId` in the same transaction so concurrent category deletion must retry. Reassign or archive all current offers before deleting a category. Archival retains the package, media and booking snapshots.

## Booking aggregate

| Field group in `bookings` | Contents | Mutability |
| --- | --- | --- |
| Identity | id, human-readable reference, customerId, managerId, businessId, packageId, createdAt | Fixed |
| Event | eventType, local eventDate, timeZone, guestCount, venue, contact, specialRequirements, customer display name at request | Fixed for this workflow |
| Snapshot | packageVersion, name, description, category name, business name, package images, menu rows with image references, minimum, additionalInfo, unitPriceMinor, currency, totalMinor | Immutable copy at request |
| Service | bookingStatus, transition history with actor, from, to and timestamp, completedAt | Only [BR03 transitions](../product/business-rules.md#br03-booking-state-machine) |
| Collection | paymentStatus, activeAttemptId, settledAttemptId, paidAt, refundedAt, reconciliation flag | Payment service only. Never clear settledAttemptId after success. |
| Concurrency | creationKey, normalized request digest, version, updatedAt | Creation identity stays fixed. Each change increments version. Decisions also require an exact version match. |

A unique reference and a unique customerId + creationKey pair protect creation. Query indexes cover customerId + descending createdAt, managerId + bookingStatus + eventDate, managerId + descending createdAt, bookingStatus + paymentStatus + managerId, packageId and normalized customer name for Admin lookup. Measure combined Admin filters before adding more indexes.

**Example.** For rate 50,000 minor units and 100 guests the snapshot total is 5,000,000. Editing the catalogue package to 60,000 changes only subsequent bookings. A renamed business or archived offer never changes either the original terms or the manager query.

The API supplies the authenticated customer identity separately. `createBooking` parses a strict request, hashes the normalized fields and replays an existing customer/key only for the same digest. It matches the published package at the requested version and updates `lastBookingId` inside the transaction. This causes concurrent offer edits to conflict without incrementing the advertised revision. It checks the manager, business and category before copying the terms. The booking, acknowledgement and audit entry commit together.

Snapshot immutability is enforced by the repository. No update accepts replacement terms. Service changes match the owner, prior state and expected version, then append history and record activity. Payment changes target only the payment summary and version metadata. The database also validates the minimum, menu and total on every write. A privileged raw update can replace a valid snapshot with another valid one. Restrict direct database writes and use the repository for all booking changes.

## Payment ledger and support records

| Collection | Stored facts | Integrity and query indexes |
| --- | --- | --- |
| `transactions` | Booking, customer, manager and business IDs, provider, environment, merchant ID, idempotency key, immutable amount, currency, phase, status, open and everSettled flags, allowlisted checkout URL, provider reference, method, reason and timestamps | Unique merchantTransactionId. Unique bookingId + idempotencyKey. Unique provider + environment + providerReference for string references. Two partial unique keys described below. Customer or manager + creation time, settled manager + verification time, open phase + nextCheckAt |
| `reviews` | Booking, customer, package, integer rating 1–5, feedback and publication consent | Unique bookingId. Publication + descending creation time globally and by package. The owning customer can add one review after completed, paid service. New reviews are private. Publication requires consent |
| `notifications` | Recipient, event key, booking, type, summary, creation and read time | Unique recipientId + eventKey. Recipient + descending creation time with and without readAt. A null readAt marks unread |
| `auditLogs` | Actor or service, action, resource type and ID, outcome, reason, request ID and time | Resource + descending time, actor + descending time, request ID. Use insert-only data privileges for the API on this collection |
| `bookingIssues` | Booking, reporting Admin, type, reason, disposition, notes and append-only case history with actor and time | Booking + descending creation time. Status + descending creation time. Updates are versioned and audited transactionally |
| `adminGuards` | Singleton version used to serialize administrator role/access changes | Shared write lock; stored in a separate domain collection and updated inside the administrator mutation transaction |

The application keeps attempts separate so retries cannot replace a failure or inflate revenue. MongoDB [partial unique indexes](https://www.mongodb.com/docs/manual/core/index-partial/) enforce two limits independently across all server instances.

| Unique key on `transactions.bookingId` | Filter | Why it persists |
| --- | --- | --- |
| `one_open_attempt` | `open: true` | Reserved and held attempts block competing checkouts until independent verification closes them |
| `one_lifetime_settlement` | `everSettled: true` | The first settlement owns this key permanently, including after a full refund |

Future modules may add a `gatewayEvents` inbox keyed by provider and evidence digest, an `outbox` keyed by event and recipient, and an optional `wishlist`. Reconciliation and delivery workers remain separate work.

## Atomic writes and recovery

`atomic` uses the [driver's transaction API](https://www.mongodb.com/docs/drivers/node/current/crud/transactions/) with snapshot reads and majority writes. Each operation uses the same session throughout. Keep provider calls outside the callback because the driver can retry it.

1. **Reserve.** `reservePayment` checks the active customer and scopes the request to their booking. Checkout has no client amount or other mutable input. A repeated booking/key returns the saved attempt for the same customer and environment. A new attempt requires Completed service, Pending or Failed payment, no active attempt, no prior settlement and no investigation flag. Updating the booking pointer and inserting the attempt for the stored total are atomic.
2. **Initialize once.** Only the caller receiving `created: true` may initialize hosted checkout after commit. If it crashes, query the provider by the stored merchant transaction ID. `nextCheckAt` schedules a check. It never expires the reservation.
3. **Verify.** SSLCOMMERZ success evidence must pass the official validation API before calling `applyPaymentResult`. Browser returns cannot settle a payment; failure/cancellation also require a matching terminal provider query. The repository matches environment, merchant ID, amount, currency, risk and the original booking. An uncertain or mismatched active result leaves the attempt open in `held`. Conflicting final evidence or a reused provider reference flags the booking for investigation.
4. **Close.** A verified failure clears the active pointer and retains the reason. A fresh key may retry. A verified success closes the attempt, records `paidAt` and `settledAttemptId` and writes one receipt notice and audit entry in the same transaction. A replay of identical evidence returns the existing result.
5. **Refund.** Only a matching full reversal against the original paid attempt records `refundedAt`. The booking stays Completed. The original reference, verification time and `everSettled` remain intact. A delayed success cannot reopen a refunded payment.

## Analytics

The [analytics endpoints](api-contracts.md#dashboard-analytics) read one MongoDB snapshot so a concurrent checkout cannot appear as both received and outstanding. Each pipeline starts with the authenticated customer or manager profile ID. Only Admin may omit the owner predicate. Current profile and non-archived package counts describe inventory today, independent of the activity filter.

Reporting uses a half-open interval from midnight on the first selected date through, but excluding, midnight after the last selected date. MongoDB resolves calendar days with `$dateFromString` and `$dateAdd` and groups months with `$dateToString`, all in `Asia/Dhaka`. For example, February 2026 starts at `2026-01-31T18:00:00Z` and ends at `2026-02-28T18:00:00Z` exclusive.

**Refund treatment.** An ever-settled payment remains a successful transaction and contributes gross revenue on `verifiedAt`. The unique `one_lifetime_settlement` index enforces one such transaction per booking. A full refund contributes to reversals on `refundedAt`. Net subtracts that amount once, even when the original payment was outside the interval. For a BDT 8,000 February payment reversed in March, February records BDT 8,000 gross and net. March records zero gross, BDT 8,000 refunded and negative BDT 8,000 net. A refund never creates an outstanding balance. MongoDB sums integer minor units as Decimal128 and returns exact integer strings for aggregate monetary fields.

| Question | Pipeline |
| --- | --- |
| Booking counts and distribution | Match owner and creation date. Use facets for counts by local month, current state and, for Admin, manager. Fill missing states with zero. Return recent records separately in descending creation order. |
| Monthly revenue and successful payments | Select ever-settled attempts, group by local month of verifiedAt, sum original amounts and count distinct booking IDs. Group reversals separately by refundedAt. |
| Outstanding balance | Within that creation cohort, match Completed with Pending or Failed on bookings. Count and sum snapshot totals. Include bookings without attempts. |
| Popular packages | Match accepted stages, group by immutable package ID, count bookings, sort by count descending then ID, limit to five. Use snapshot labels for archived offers. |
| Admin overview | Group profiles by role, count non-archived packages, combine booking counts, completed events and receipts. Never multiply amounts by joining all retry attempts to every booking. |

## Data stewardship

Use private projections for phone numbers, venue, name and instructions. Do not persist raw card data, bearer tokens in application records or complete provider payloads. Review backup access, restore tests, record retention and deletion policy before launch. Preserve payment evidence and historical media references according to the approved policy. Use expiry only for genuinely transient data, never for settlement uniqueness or unresolved work.
