# MongoDB data model

The catalogue describes what customers can book today. Each booking preserves the terms they accepted. Payment attempts record the outcome of each checkout. Keeping these records separate lets managers change their offers without rewriting a customer's history.

Use the [business rules](../product/business-rules.md) for permitted state changes and the [API contracts](api-contracts.md) for request and response formats.

## Relationships

```mermaid
erDiagram
    AUTH_USER ||--|| PROFILE : identifies
    PROFILE ||--o| BUSINESS : manages
    BUSINESS ||--o{ PACKAGE : publishes
    CATEGORY ||--o{ PACKAGE : groups
    PACKAGE ||--|{ MENU_ITEM : embeds
    PROFILE ||--o{ BOOKING : requests
    BUSINESS ||--o{ BOOKING : serves
    PACKAGE ||--o{ BOOKING : supplies
    BOOKING ||--|| SNAPSHOT : embeds
    BOOKING ||--o{ PAYMENT_ATTEMPT : tracks
    BOOKING ||--o| REVIEW : receives
    BOOKING ||--o{ ISSUE : concerns
    PROFILE ||--o{ NOTIFICATION : receives
```

`MENU_ITEM` and `SNAPSHOT` are embedded values. Identity stores are managed by Better Auth. Other names below are proposed physical collections. One manager per business and one business per manager are initial assumptions. The business ID is stable across name changes.

## Data conventions

- Use MongoDB ObjectIds for domain references and canonical string representations at HTTP boundaries. Keep Better Auth user IDs in the adapter's canonical format and map them once. Never join on a mutable business name or email.
- Use UTC instants for creation, updates, audit history and settlement. Store event dates as validated local `YYYY-MM-DD` plus an explicit business time zone, initially `Asia/Dhaka`. Keep a monotonic integer `version` on mutable domain records. Expose the package version as `packageVersion` on the booking request and snapshot.
- Persist BDT as integer minor units in 64-bit fields. Bound values to safe API integers and the supported merchant range. Convert provider decimal strings exactly at the boundary. Never accept an imprecise floating-point total.
- Validate writes with server schemas and MongoDB validators for required fields, types, ranges and enums. Enforce references in services. Use explicit projection lists for each audience. Index examples below are ordered from left to right. A minus sign indicates descending order.

## Identity and catalogue

| Collection | Essential fields and rules | Primary indexes |
| --- | --- | --- |
| Better Auth stores | User, linked accounts, session, verification and JWT key material. Credential ownership and email verification stay with the adapter. | Verify unique email, session and provider identity constraints during deployment against the pinned adapter version. |
| `profiles` | userId, role (Customer, Manager, Admin), active, phone, address, avatarId, authorizationVersion, version, timestamps. Identity name and verified email come from auth. | Unique userId. Role + active. Maintain normalized name and email lookup projections for authorized search. |
| `businesses` | managerId, name, description, phone, address, imageId, authorization state, authorizedBy, timestamps, version | Unique managerId. State + name. |
| `categories` | name, normalizedName, description, imageId or icon, active, version | Unique normalizedName. |
| `media` | ownerId, purpose, Cloudinary public ID, versioned delivery URL, format, dimensions, bytes, creation time | Unique provider public ID and version. Owner + purpose. |
| `packages` | businessId, managerId, categoryId, name, normalizedName, description, imageIds, unitPriceMinor, currency, minGuests, menu array, additionalInfo, featured, visibility, moderation, archivedAt, version | Business + archive state + updated time. Public eligibility + category + price + ID. Additional price + ID order for cross-category browsing. |

A menu row contains an item ID local to the package, name, short description, food category and optional imageId. Require at least one row and a package image. Use a bounded array so one package and its frozen snapshot fit safely within a document. Separate manager visibility from Admin moderation. Check current manager, business and category eligibility before returning a public result. Moderator edits never transfer ownership.

For name search, support escaped, normalized matching and cap query length. Test a dedicated search index if substring scans become expensive. Inspect query plans with and without category filters. A sort includes a stable ID tie-breaker. Count after visibility and filter predicates, before page slicing.

## Booking aggregate

| Field group in `bookings` | Contents | Mutability |
| --- | --- | --- |
| Identity | id, human-readable reference, customerId, managerId, businessId, packageId, createdAt | Fixed |
| Event | eventType, local eventDate, timeZone, guestCount, venue, contact, specialRequirements, customer display name at request | Fixed for this workflow |
| Snapshot | packageVersion, name, description, category name, business name, package images, menu rows with image references, minimum, additionalInfo, unitPriceMinor, currency, totalMinor | Immutable copy at request |
| Service | bookingStatus, transition history with actor, from, to and timestamp, completedAt | Only [BR03 transitions](../product/business-rules.md#br03-booking-state-machine) |
| Collection | paymentStatus, activeAttemptId, settledAttemptId, paidAt, refundedAt, reconciliation flag | Payment service only. Never clear settledAttemptId after success. |
| Concurrency | creationKey, normalized request digest, version, updatedAt | Creation identity stays fixed. Every state change checks and increments version. |

Use a unique reference and a unique customerId + creationKey pair. Add customerId + descending createdAt, managerId + bookingStatus + eventDate, managerId + descending createdAt, bookingStatus + paymentStatus + managerId, packageId and an indexed normalized customer name for Admin lookup. Measure combined Admin filters before adding more indexes.

**Example invariant.** For rate 50,000 minor units and 100 guests the snapshot total is 5,000,000. Editing the catalogue package to 60,000 changes only subsequent bookings. A renamed business or archived offer never changes either the original terms or the manager query.

## Payment ledger and support records

| Collection | Fields | Constraints and access |
| --- | --- | --- |
| `paymentAttempts` | bookingId, customerId, managerId, businessId, merchantTransactionId, provider, environment, idempotencyKey, digest, amountMinor, currency, status, phase, open, everSettled, providerReference, method, risk flag, reason, initiatedAt, verifiedAt, refundedAt, nextCheckAt | Unique merchantTransactionId. Unique bookingId + idempotencyKey. Partial unique provider + environment + providerReference when present. Index managerId + verifiedAt and phase + nextCheckAt. |
| `gatewayEvents` | provider, merchantTransactionId, event identity digest, receivedAt, verification outcome, processedAt, retry schedule | Unique provider + event digest. Store allowlisted evidence only. Pending events can resume after a worker crash. |
| `reviews` | bookingId, customerId, packageId, rating, feedback, publishConsent, publicationState, createdAt | Unique bookingId. Public eligibility + descending createdAt. |
| `issues` | bookingId, openedBy, type, reason, description, state, assignedAdminId, resolution, history, version | Booking + createdAt, state + updatedAt. Admin case access only. |
| `notifications` | recipientId, eventKey, type, bookingId, safe summary, createdAt, readAt | Unique recipientId + eventKey. Recipient + descending creation time. |
| `outbox` | eventKey, recipientId, channel, state, leaseUntil, attempts, nextRunAt | Unique eventKey + recipientId + channel. State + nextRunAt. |
| `auditEvents` | actorId or service identity, action, resource ID, reason, outcome, request ID, time | Append only. Resource + time and actor + time. Avoid raw payloads. |
| `wishlist`, optional | customerId, packageId, createdAt | Unique customerId + packageId. Calendar and PDF read existing bookings. |

The public payment status is Pending, Paid, Failed or Refunded. Internal phases can distinguish reserved, redirected, verifying, held and closed. Enforce **two partial unique indexes** on bookingId in `paymentAttempts`, one filtered to `open = true` and one to `everSettled = true`. Store both flags explicitly. A settled attempt keeps `everSettled` through refund. Treat any conflicting verified success as an incident. Never overwrite the first settlement.

## Atomic writes and recovery

Use a replica set or sharded cluster for [multi-document transactions](https://www.mongodb.com/docs/manual/core/transactions/). Confirm unique indexes are active before opening writes. External calls must remain outside retryable transactions.

| Operation | Atomic boundary | Failure or race |
| --- | --- | --- |
| Booking | Read eligible terms, conditionally touch the package at its expected version, insert a booking with immutable terms, an acknowledgement event and an audit record. | A concurrent edit forces a fresh check. A repeated creation key with equal digest returns the original booking. Changed input gives a conflict. |
| Decision or service update | Match ID, current owner, expected state and version. Append history, update state, enqueue notice. | Zero matches returns a scoped denial or state conflict. Never apply both cancellation and confirmation. |
| Checkout | Match Completed, outstanding, owner, no settlement and no active attempt. Reserve attempt and active pointer together. | Only one reservation may call the gateway. On a crash query the merchant ID before releasing any hold. |
| Settlement | After independent validation, match the active attempt and original total. Set Paid, close the attempt, keep the permanent settlement reference, write the notification and audit event. | Duplicate identical evidence returns the existing result. A mismatch or unknown result stays held. No double count. |
| Failure or refund | Close a conclusively failed attempt and clear its active pointer, or record a verified reversal against the original settlement. | Failed attempts can be retried after release. Refunds preserve the success identity and cannot reopen checkout. |
| Access change | Check actor and target, write role or active state, invalidate old authorization and record the reason. | Deny stale credentials immediately. Coordinate session revocation with Better Auth and retry any failed cleanup. |

## Analytics

Apply the requester scope before any grouping or joining. Apply the same scope to each branch of a multi-collection operation.

| Question | Proposed pipeline |
| --- | --- |
| Booking counts and distribution | Match owner or platform and period. Group by manager and state. Fill missing states with zero. Return recent records separately in descending creation order. |
| Monthly revenue and successful payments | Select ever-settled attempts, group by local month of verifiedAt, sum original amounts and count distinct booking IDs. Group reversals separately by refundedAt. |
| Outstanding balance | Match Completed with Pending or Failed on bookings. Count and sum snapshot totals. Include bookings without attempts. |
| Popular packages | Match accepted stages, group by immutable package ID, count bookings, sort by count descending then ID, limit. Use snapshot labels for archived offers. |
| Admin overview | Group profiles by role, count non-archived packages, combine booking counts, completed events and receipts. Never multiply amounts by joining all retry attempts to every booking. |

## Data stewardship

Use private projections for phone numbers, venue, name and instructions. Do not persist raw card data, bearer tokens in application records or complete provider payloads. Review backup access, restore tests, record retention and deletion policy before launch. Preserve payment evidence and historical media references according to the approved policy. Use expiry only for genuinely transient data, never for settlement uniqueness or unresolved work.
