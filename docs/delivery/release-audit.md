# FeastWeave release audit

The local product requirements S01–S21 and BR01–BR05 govern this review. S22 lists independent extensions. Existing edits in both repositories are part of the starting point. No production database or provider account is a test target.

## Priorities recorded before implementation

| Priority | Finding | Evidence and acceptance check |
| --- | --- | --- |
| P0 | Booking detail compares a domain profile ID with an auth ID. Some private query keys omit the account. | Distinct IDs in a real browser session must still allow the owner to read, cancel, pay and review. Changing accounts must never reuse private results. |
| P0 | Manager progress sends `nextStatus` while Express requires `stage`. | Exercise real request, acceptance and service steps through completion, including invalid transitions. |
| P0 | Checkout range is enforced only after delivery. The gateway request omits the phone, assumes an address and city, and verification can cross environments in the worker. | Reject unpayable requests up front, use validated customer details, fence merchant environments and retain holds on ambiguous evidence. |
| P0 | Access changes increment authorization versions but existing login sessions can request fresh tokens. Role changes can strand outstanding commitments. | Revoke previous sessions, serialize authority and booking changes and exercise denial and race cases. |
| P1 | Personal profile and identity updates are separate writes. Some input bounds disagree with storage. | Fail together, preserve credentials and check invalid values and rollback. |
| P1 | Manager search ignores reference and package, request status is overwritten, the documented events route is absent, and outstanding lists stop after one page. | Match filters, scope, pagination and permissions across both applications. |
| P1 | Customer favorites and messages, manager reviews and team routes render static empty screens. There is no approval path for consented reviews, featured selection or catalogue corrections. | Provide real, scoped workspaces and audited moderation. Avoid inventing team permissions or exposing private feedback. |
| P1 | Account search hydrates every profile and performs up to four queries per candidate. Notification polling doubles requests. | Bound page work, validate search totals and measure query counts. |
| P1 | Identity verification and first-admin setup need operational flows. Security headers and tracked configuration examples are absent. | Configure safe defaults and verify isolated sign-in, recovery, privileged access and setup paths. |
| P2 | Two moderate npm findings in the API watcher, incomplete metadata and limited browser coverage. | Clean audits, production builds, real isolated browser journeys, responsive checks and updated release notes. |

## Execution log

- [x] 1. Discovery and baseline. Inventory covered 131 client source files and 52 API source files, route dispatch, schemas, test fixtures, deployment files and project documentation. Node 26.15.0 and npm 11.21.3. Client tests 114 passed, server tests 16 passed, isolated MongoDB tests 60 passed. Client build passed, 55 JavaScript chunks totaling 2,480,749 uncompressed bytes. npm audit reported 0 client and 2 moderate server findings.
- [x] 2. Security, architecture and database integrity. API typecheck and 30 focused tests passed. Both lockfiles now have zero npm audit findings. Database setup remains a separate operator action.
- [x] 3. Backend workflows. API typecheck and all 60 existing MongoDB tests passed. Added calendar, wishlist, verification, moderation and notification flows. New workflow tests are recorded below.
- [x] 4. Frontend workflows. Client typecheck and 37 focused UI tests passed, including distinct auth and profile IDs, payment actions, uploads, session restoration and booking forms.
- [x] 5. Role workspaces. API typecheck, administrator integration scenario and 24 dashboard tests passed. Added audited first-admin enrollment, business access information, scoped reviews and inboxes, package corrections and unpaid filtering.
- [x] 6. Integration. Nine isolated identity and admin integration tests and 23 focused client tests passed. Chromium confirmed customer registration, deep links, saves, submission, acceptance and inbox reads. Fixed server component serialization and an unintended native submit when moving to review. The first browser passes exposed viewport and debounced selection cases for the next phase.
- [x] 7. Responsive design and accessibility. Typecheck, 24 focused client tests and all 6 browser tests passed. Verified keyboard focus, 375, 390, 768, 1280 and 1440 px layouts, local table scrolling, review before submit, print styles, manager progress through completion and persisted catalogue correction.
- [x] 8. Performance. A controlled 24-profile directory search fell from 73 database read commands to 1, median 34.00 ms to 7.66 ms. Directory, checkout and callback tests passed, plus 5 client tests and both typechecks. Removed the unused dashboard overview, deferred the assistant, deduplicated checkout authentication and reused observed offer versions.
- [x] 9. Test suites and fixes. 118 client tests, 18 API unit tests, 61 isolated MongoDB integration tests and 11 browser journeys passed. Fixed role-specific booking counts, payment detail links, event grouping, stale preconditions and foreign review handling. Final directory timing with customer counts was 8.68 ms median. API production compilation, both typechecks, lint and formatting passed.
- [x] 10. Release configuration and documentation. Updated both environment examples and READMEs, deployment and rollback instructions, API contracts, architecture and test plan. Both production builds passed. A temporary local instance of the built client served SEO files and security headers, redirected a private deep link with 307 and returned 404 for both dev previews and a missing page.
- [ ] 11. Final verification

## Role boundaries

| Operation | Customer | Manager | Admin |
| --- | --- | --- | --- |
| Public menus and help | Browse | Browse | Browse |
| Profile | Own identity and contact | Own identity and business | View identity |
| Catalogue | Discover and save | Own authorized business | Moderate and correct, manage categories |
| Booking | Request, inspect own and cancel Pending | Assigned only, decide and progress | Inspect and handle cases |
| Payments | Own eligible checkout and history | Assigned history | Platform history |
| Settlement | Provider evidence only | Provider evidence only | Provider evidence only |
| Reviews | Own paid completed event once | Eligible published feedback for own business | Consent and eligibility required for publication |
| Access | None | None | Audited role and access changes |
| Analytics and notices | Personal | Business and personal notices | Platform and personal notices |
