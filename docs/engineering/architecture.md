# System architecture

The implemented system has a Next.js client and a modular Express API in separate repositories. Next.js forwards browser requests for `/api/auth/*` and `/api/v1/*` to the same Express origin. Express owns the [business rules](../product/business-rules.md) and writes to a transaction-capable MongoDB deployment. Browser interactions, server rendering and payment reconciliation use the same pricing and access rules.

## Components and trust boundaries

```mermaid
flowchart LR
    Browser["Browser"] -->|Pages| Next["Next.js App Router"]
    Next -->|Auth rewrite with session cookie| Auth["Better Auth on Express"]
    Next -->|API rewrite with JWT for protected requests| API["Express domain API"]
    Next -->|Scoped server reads| API
    Next -->|Session resolution| Auth
    Auth <--> Google["Google OAuth"]
    Auth -->|MongoDB adapter| DB[("MongoDB")]
    API -->|Authorization and business rules| DB
    API -->|Processed photos| Images["ImgBB"]
    Auth -->|Password recovery| Email["Resend"]
    API -->|Eligible public packages| AI["Gemini"]
    API -->|Session and validation| Gateway["SSLCOMMERZ"]
    Browser -->|Hosted checkout| Gateway
    Gateway -->|IPN and browser return| Pay["Express gateway handlers"]
    Pay -->|Validate and reconcile| Gateway
    Pay --> DB
    Jobs["Payment reconciliation worker"] --> DB
    Jobs -->|Order query| Gateway
```

The server application handles authentication, domain requests and provider callbacks. It persists recipient-scoped in-app notifications in the same transaction as the corresponding booking or verified payment state change. A scheduled worker reconciles unresolved payments; email notification delivery is not implemented. Only server components access MongoDB, provider secrets and settlement records.

## Ownership by layer

| Boundary | Owns | Calls and restrictions |
| --- | --- | --- |
| App Router layouts and pages | Public navigation, rendering, deep links, role-aware shell, loading, error and missing pages | Resolve sessions before private rendering. Fetch through Express. Keep personalized responses out of public caches. |
| Interactive UI | shadcn/ui, Tailwind, Motion, Lucide, accessible forms, Sonner, Recharts | React Hook Form and Zod provide early feedback. Render totals and action eligibility returned by the server. |
| TanStack Query | Remote state, pagination and mutation lifecycle | Key public lists by normalized criteria. Key private data by principal, role and filters. Purge on logout or authority change. No optimistic payment, privilege or service transition. |
| Express transport | Routing, input limits, authentication, authorization, validation, errors, request IDs | Mount the [Better Auth handler](https://better-auth.com/docs/integrations/express) before general body parsing. Isolate provider form parsing from JSON endpoints. |
| Domain modules | Identity and access, catalogue and categories, bookings, payments, analytics, reviews, notifications, incidents and assistant | Services own state transitions, pricing and scope. Controllers adapt HTTP. Repositories apply ownership in the database query. |
| Adapters and storage | MongoDB, signed media, gateway, Gemini, optional email | Adapters map provider messages to explicit results. Keep external calls outside retried database transactions. |
| Recovery tasks | Pending provider verification and abandoned payment attempt reconciliation | Recheck gateway state on a bounded schedule; in-app notifications are committed with their domain event, not delivered by a worker. |

## Authentication flow

1. Better Auth uses the [MongoDB adapter](https://better-auth.com/docs/adapters/mongo) for email/password and Google identity. The server creates the Customer access record before granting domain access. Complete an optional registration photo upload after identity creation so the upload has a verified owner. Missing access records fail closed and can be repaired idempotently.
2. Better Auth maintains a secure HttpOnly session cookie. Browser refresh and server rendering use that session to resolve identity and obtain a short-lived API token. Follow [Better Auth JWT](https://better-auth.com/docs/plugins/jwt) for token issuance and JWKS. Store client API tokens in memory. Never put tokens in URLs or persistent web storage.
3. Protected domain requests send a bearer JWT. Verify the signature with trusted keys, pinned algorithms, expected issuer and audience, expiry, applicable time claims and subject. Bind the signed token to a session identifier. Check the live session and account on every protected operation so that logout and suspension take effect immediately. See [OWASP REST guidance](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html).
4. Resolve current role and business from server records. Enforce action permission and object ownership on every read, write and aggregate. Require both a valid role and the appropriate relationship. This implements the [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
5. On token expiry, coordinate a single session-backed renewal. Retry a safe read once. Repeat mutations only with their original idempotency key or after reading the current result. On logout, revoke the session and clear private queries. When the network check fails, preserve the requested path and offer a retry.

The Next.js proxy preserves deep links for visitors without a session cookie. The dashboard layout, client guard and Express enforce access independently. The UI keys private data by the signed-in account and compares domain ownership against the profile ID returned by `/me`. The session and authorization version change together on access changes. Provider credentials stay server-side.

**Hosting dependency.** Route `/api/auth/*` and `/api/v1/*` to Express, preserving the expected public origin, cookies, request bodies and HTTPS information. For split origins, explicitly configure trusted origins, exact credentialed CORS responses, OAuth callback URLs and cookie policy. Test the deployed browser paths. Restrict cookie-authenticated changes with origin checks and CSRF protection. The gateway notification path uses provider verification separately.

## Booking flow

```mermaid
sequenceDiagram
    actor C as Customer
    participant API as Express
    participant DB as MongoDB
    actor M as Catering manager
    C->>API: Package ID, revision, event and request key
    API->>DB: Check identities, active offer and guest minimum
    API->>API: Compute integer total from stored rate
    API->>DB: Save snapshot, Pending status and acknowledgement event
    API-->>C: Booking ID and immutable total
    M->>API: Accept assigned Pending booking with version
    API->>DB: Conditional update and confirmation event
    API-->>C: Confirmation on next authorized refresh
    M->>API: Preparation, service start and completion in order
    API->>DB: Check each transition and record event
    C->>API: Read Completed booking
    API-->>C: Full payment action available
```

Rejection or cancellation ends the booking before confirmation. Active pages refetch on focus, after mutations and at a bounded interval while awaiting a decision. Invalidate affected detail, lists, notices and metrics. A server state conflict prompts a reload of the affected record.

## Settlement flow

```mermaid
sequenceDiagram
    actor C as Customer
    participant API as Express
    participant DB as MongoDB
    participant G as SSLCOMMERZ
    C->>API: Request checkout for booking ID
    API->>DB: Reserve one attempt for eligible owner and amount
    API->>G: Start hosted session with saved full amount
    G-->>API: Gateway URL
    API-->>C: Redirect to hosted payment page
    C->>G: Complete payment
    par Provider notification
        G->>API: IPN with transaction reference
        API->>G: Validate against merchant records
        G-->>API: Verified facts or uncertain result
        API->>DB: Apply once or queue reconciliation
    and Customer return
        G-->>C: Return via configured callback
        C->>API: Retrieve own payment state
        API-->>C: Processing, failure or verified receipt
    end
```

IPN means instant payment notification. The two paths may arrive in either order. An abandoned browser session does not cancel a charge. Use the [provider IPN](https://sandbox.sslcommerz.com/doc/v4/ipn.html), [validation](https://sandbox.sslcommerz.com/doc/v4/order-validation.html) and [order query](https://sandbox.sslcommerz.com/doc/v4/order-query.html) interfaces to reconcile. Never create a new external session from a retried database callback. A successful gateway charge followed by a failed local write must be recoverable by its stored merchant transaction ID.

## Grounded assistance

1. Limit request size and rate. Parse the user's event type, guest count, budget and preferences. Ask a clarifying question if the constraints cannot be interpreted safely. Do not collect names, addresses or payment details.
2. Query published packages belonging to enabled businesses. Apply guest minimum, budget and known menu constraints in the API. Send a bounded set of public fields and a curated FAQ to Gemini. Treat prompts and catalogue text as untrusted content.
3. Request structured package IDs, menu item references and an explanation category. Validate output against the eligible packages and current records. Use the API to generate visible price, links, totals and availability wording. Validate even [structured model output](https://ai.google.dev/gemini-api/docs/structured-output). Reject unsupported claims.
4. Return a truthful no-match result or a retryable failure with a direct catalogue link. Suggestions use included food items and cannot write bookings, alter pricing, access private resources or assert unverified dietary suitability.

## Media, analytics and operations

- Express verifies the owner and purpose of a photo, bounds the upload, checks the decoded format and strips metadata before sending WebP to [ImgBB](https://api.imgbb.com/). MongoDB holds the owner, namespaced provider ID, version, public URL and creation time. Removing a reference leaves the hosted file intact, including images used in booking history.
- Better Auth creates expiring, single-use password reset tokens. Express sends reset links and change notices through [Resend](https://resend.com/docs/api-reference/emails/send-email). Links point to the configured client origin. Provider keys stay on Express.
- Aggregate on the server from scoped booking and payment records. The [database design](data-model.md#analytics) defines which timestamps and amounts feed each chart. Recharts presents values and a text equivalent.
- Record structured request IDs, actor and resource IDs, action outcomes, state transitions and provider latency. Redact cookies, JWTs, passwords, connection strings, validation URLs containing credentials, chat text, contact data and payment payloads. Limit access to logs and change history.
- Monitor authentication failures, unavailable APIs, stale verification jobs, mismatched provider evidence, duplicate settlement alerts and notification-write failures. Back up the database, rehearse restoration and reconcile gateway records after recovery. A provider outage should leave unaffected browsing and event operations available.

See the [implementation plan](../delivery/implementation-plan.md) for environment prerequisites and the [API contracts](api-contracts.md) for transport details.
