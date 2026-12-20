# Implementation plan

Start with a deployable web client and API, then build the booking journey from catalogue publication through verified payment. The [architecture](../engineering/architecture.md) defines service boundaries. The [test coverage map](test-coverage.md) links each feature to its acceptance criteria.

## Dependency map

```mermaid
flowchart TD
    F["1 Foundations and deployment baseline"] --> I["2 Identity and access"]
    F --> UI["3 Navigation and design"]
    I --> C["4 Business and catalogue"]
    UI --> D["5 Discovery"]
    C --> D
    D --> B["6 Booking"]
    I --> B
    B --> E["7 Service delivery"]
    E --> P["8 Settlement"]
    D --> AI["9 Assistance"]
    P --> R["10 Records and reporting"]
    E --> R
    AI --> Q["11 Release"]
    R --> Q
    UI --> Q
```

Identity and public navigation can proceed in parallel once the session contract is defined. Recommendations can start when the catalogue is searchable. Revenue reporting depends on verified transactions.

## Milestones

| Milestone | Depends on | Outcome and verification |
| --- | --- | --- |
| 1. Foundations | [API contracts](../engineering/api-contracts.md) and hosting plan | Establish the client and API builds, TypeScript checks, linting, tests, configuration validation, error responses, database connectivity and indexes. Verify a page and an API request over HTTPS. |
| 2. Identity and access | 1, Google client and trusted origins | Implement Better Auth, access records, registration, sign-in, session refresh, logout and initial Admin provisioning. Test token rejection and the [role matrix](../product/business-rules.md#br01-identity-and-access). |
| 3. Navigation and design | 1, session contract | Build shared components, navigation, footer, About, Contact, sign-in, registration, dashboard layouts and recovery states. Verify keyboard access and responsive layouts. Connect session data from 2. |
| 4. Business and catalogue | 2, image hosting | Support manager authorization, business profiles, category management, embedded menus, uploads and moderation. Verify ownership and the preservation of historical bookings. |
| 5. Discovery | 3 and 4, published offers | Connect home, search, customer explorer and package details to the [catalogue API](../engineering/api-contracts.md#catalogue). Verify combined filters, both price orders, page totals, reset and empty results. |
| 6. Booking | 2 and 5, date and pricing policies | Save event details and original terms, calculate the total server-side and support cancellation. Exercise minimum guest counts, changed offers and repeated requests. |
| 7. Service delivery | 6, notification storage | Connect decisions, schedule, progress, customer notices, Admin search and case handling. Verify [state transitions](../product/business-rules.md#br03-booking-state-machine) and concurrent decisions. |
| 8. Settlement (sandbox) | 7, sandbox merchant account and reachable callbacks | Implemented owner-only hosted checkout, durable attempts, official notification validation, verified result pages, manager history and scheduled reconciliation. Live credentials, production callback rehearsal and the operational exception owner remain release prerequisites. |
| 9. Assistance | 5, Gemini access and approved help content | Recommend eligible offers, enforce budgets and handle no results or outages. Base payment answers on the [settlement rules](../product/business-rules.md#br04-payment-and-recovery). |
| 10. Records and reporting | 7 and 8, representative activity | Build role-specific histories, reviews, testimonials, MongoDB aggregations and accessible Recharts views. Reconcile the [reference dataset](test-plan.md#reference-dataset-for-t25). |
| 11. Release | Integrated client, API and worker | Run the booking journey in the deployment environment with separate accounts and sandbox payment. Verify deep links, callback routing and the [release criteria](test-plan.md#exit-criteria). |

## Definition of done

- Confirm the user journey against its [acceptance criteria](../product/user-stories.md), including loading, empty, failure and recovery states on small and large screens.
- Verify permitted and denied operations on the server, including access to related records, search results, exports and dashboard totals.
- Run relevant unit, integration and browser checks. Record the tested versions, environment, results and any outstanding risks.
- Update the affected screens, domain rules, API contracts, data model and tests together. Include migration or rollback steps when a change affects stored data or deployment.

## Integration prerequisites

| Dependency | Needed before | What to prepare and verify |
| --- | --- | --- |
| Hosting, HTTPS and origins | Sign-in and provider tests | Public site and API base, routing, trusted origins, OAuth callback and cookie behavior on actual domains. Check direct refresh and inactive sessions. |
| MongoDB | Identity and writes | Separate test and live databases, scoped credentials, replica set or sharded cluster, schema validators, unique indexes, backup and restore rehearsal. |
| Better Auth and Google | Account journey | Server secret, public auth URL, trusted origins, Google client and secret, callback URL, JWT issuer and audience, key rotation and session revocation. |
| ImgBB | Upload-enabled profiles and catalogue | Server API key, file and pixel limits, owner checks, public image delivery and historical media policy. |
| Resend | Password recovery | Server API key, sender address, verified domain and public client origin for reset links. |
| SSLCOMMERZ | Checkout and reconciliation | Separate sandbox and production stores, merchant credentials, required customer fields, order limits, HTTPS success/failure/cancel and IPN endpoints, durable job scheduling and exception owner. |
| Gemini | Live recommendations | Server API credential, model selection, quotas, bounded inputs, timeout, approved public context and failure fallback. |
| Content | Public release | Approved business and contact details, social links, rights-cleared food images, real categories, complete packages, permission for public reviews and no invented metrics. |

Use separate secret storage for each environment. Expose only public settings, such as the site origin, to browser code. Keep credentials out of version control, screenshots and logs.

## Extension dependencies

- **PDF** depends on a stable booking snapshot, access checks and current payment state. Generate a private booking summary for the owner.
- **Email** depends on durable notification events, a configured mail provider and retry deduplication.
- **Wishlist** depends on customer identity and catalogue eligibility.
- **Calendar** depends on manager scope, confirmed event dates and an agreed local time zone.

## Open decisions

Review the [proposed policy defaults](../product/business-rules.md#open-policy-decisions) before implementing the affected behavior.

| Decision | Working proposal | Decision needed |
| --- | --- | --- |
| Session and host topology | One public origin, Express owns Better Auth, current session checked for protected API requests | Before OAuth configuration |
| Account promotion with open commitments | Resolve outstanding duties before routine promotion and preserve activity history | Before enabling role changes |
| Provider and event data | Confirm required billing fields and gateway limits. Start with future local dates and BDT. | Before finalizing the booking form |
| Incident and refund handling | Admin records cases. Reconciliation applies provider-confirmed reversals. No manual settlement. | Before payment launch |
| Reviews and retention | Require completed paid service, public consent and an approved data retention policy | Before publishing testimonials |
