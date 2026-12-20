# Test and release plan

**Local verification** is recorded in the [release audit](release-audit.md). Playwright runs Chromium against the client and Express with a disposable replica set and synthetic identities for all three roles. The API tests simulate external services. Provider sandbox and hosted checks remain independent release gates. Use the [coverage map](test-coverage.md) to select regression cases.

## Strategy

| Level | Subject | Evidence to keep |
| --- | --- | --- |
| Unit | Booking state matrix, integer prices, date boundaries, input policies, payment eligibility, AI constraints | Parameterized results and boundary cases |
| Integration | Express and Better Auth with an isolated MongoDB replica set, indexes, scoped queries, concurrent writes and reconciliation | Redacted requests, database assertions and aggregation comparisons |
| Contract | Request validation, error bodies, version headers, scoped response fields, callback and API shapes | Client/server contract results and representative redacted examples |
| UI and end-to-end | Registration, role access, persisted requests and decisions, delivery stages, histories, moderation and viewport checks | Test output and redacted findings. Keep authenticated traces off. |
| Release | Deployed client and API versions, deep links, HTTPS callback routing and provider configuration | Release identifiers, deployment checks and redacted transaction references |

Use fast deterministic provider substitutes for failure injection and real sandbox checks for integration sign-off. Use isolated test accounts, synthetic addresses, non-sensitive images and a controlled clock. Never run concurrency or malformed-input tests against production. Do not make real charges as a routine test.

## Reference dataset for T25

In FeastWeave Server, `npm run db:seed` creates these records for 2026 in a development database. Look up a booking by `creationKey` such as `demo-B1`. The isolated `npm run test:db` suite checks these totals after seeding twice. Fixture profiles use synthetic IDs and cannot sign in.

Use two active customers, two active managers, an Admin and three non-archived packages. Record January and February in Asia/Dhaka. Values are in BDT. Each row is a distinct booking.

| Booking | Manager | Package | State | Payment evidence | Total |
| --- | --- | --- | --- | --- | ---: |
| B1 | M1 | P1 | Completed | Failed once, then verified Paid in January | 50,000 |
| B2 | M1 | P1 | Completed | No attempt | 10,000 |
| B3 | M1 | P1 | Confirmed | No attempt | 15,000 |
| B4 | M1 | P2 | Rejected | No attempt | 5,000 |
| B5 | M2 | P3 | Completed | Verified Paid in February, fully refunded in February | 8,000 |
| B6 | M2 | P3 | Completed | Failed | 12,000 |
| B7 | M2 | P3 | Pending | No attempt | 9,000 |

M1 has four bookings, two completed, one outstanding for BDT 10,000 and one success for BDT 50,000. M2 has three bookings, two completed, one outstanding for BDT 12,000, one historical success for BDT 8,000 and a matching reversal.

Admin sees seven bookings, four Completed, one Confirmed, one Rejected and one Pending. Preparation, In Progress and Cancelled are zero. Two distinct settlements give gross BDT 58,000, refunds BDT 8,000 and net BDT 50,000. Two outstanding events total BDT 22,000. Accepted popularity ranks P1 with three ahead of P3 with two. P2 has zero accepted bookings. The failed first attempt on B1 never increases revenue.

## Release and public discovery

### T01 Release inventory

Identify the client, API and worker versions, dependency locks, build artifacts and database changes for the release. Reproduce the builds from the documented setup. Check configuration for the target environment and confirm that the rollback procedure covers any schema changes.

### T02 Live deployment

Visit the deployed site over HTTPS. Open and refresh each [route](../design/screens.md) in scope under the appropriate role. Check the landing page, OAuth return, logout, denied access, CORS headers and server errors. Complete a sandbox checkout with reachable callbacks. Record browser, URL, release versions and a redacted payment reference.

### T03 Navigation and footer

Use desktop and mobile navigation before and after login. Confirm logo, name, four public links, login/register, avatar menu, dashboard and logout. Check About, Contact, footer description, quick links, contact, social links, X logo, copyright and newsletter section. Partner enquiry grants no role. The newsletter cannot report a successful subscription while delivery is unavailable.

### T04 Landing sections

Load home with slow, empty and populated data. Inspect hero, description, both actions, featured card fields, all-packages link, category navigation, illustrated four-step process, five benefits, partner invitation, assistant, testimonials and Motion. Hide the testimonial section when no reviews qualify.

### T05 Backend discovery

Seed more than two pages, tied prices, multiple categories and hidden offers. Search for a name only on the last original page. Combine category and inclusive min/max, both directions, page changes and clear. Assert server request parameters, stable order, exact total, no gaps or duplicates. Reject negative, inverted and malformed filters. Verify empty and disabled-manager exclusions.

### T06 Package detail

Open a published package with multiple items, one without a photo. Assert imagery, name, description, category, rate, minimum, all item fields, business, additional data, estimate and booking action. A hidden ID returns unavailable. A guest resumes after login.

## Identity and operations

### T07 Registration

Register by email and Google. Verify Customer on both. Check required profile fields, password boundaries, invalid email, normalized duplicate and concurrent duplicate registration, useful notices and role injection rejection. Exactly one identity per accepted email.

### T08 Sessions and Google

Exercise correct and incorrect credentials, Google consent denial, allowed return paths, page refresh, token renewal, genuine expiration, logout and a second open tab. Verify no data flashes before authorization, no redirect loop and no private cache after logout.

Request password recovery for known and unknown addresses. Check identical responses, rate limiting and a single-use 30-minute Resend link on the configured client origin. Verify matching password fields, expired and reused links, rejection of the old password and revocation of existing sessions.

### T09 Token rejection

On an isolated test API, use controlled missing, expired, malformed, wrong-audience, wrong-issuer, revoked-session and untrusted-signature tokens. Expect 401 without mutation. Check trusted key rotation and one renewal. A valid Customer token on a manager operation receives 403.

### T10 Role and ownership boundaries

Use customers C1 and C2, managers M1 and M2 and Admin A. For every protected route, test the permitted actor, wrong role, wrong owner and inactive account. Include details, search, nested IDs, updates, metrics, media, optional exports and changed payload owners. Expect scoped denial with no leaked record, count or side effect.

### T11 Booking validation

Submit missing type, location or contact, impossible or past dates, local midnight edges, zero, fractional, below-minimum and excessive guest counts. Verify safe field errors and zero writes. A valid minimum and valid future date create one Pending request. Repeat the same key and then reuse it with changed input.

### T12 Price integrity and history

Use BDT 500 × 100 and assert 5,000,000 minor units. Reject supplied totals, rates, party IDs or statuses. Change the price concurrently with a booking request. Require the original accepted revision or a stale-offer conflict. Change menu, rate and business name, then archive. Detail, original manager access and checkout retain the snapshot.

### T13 Booking transitions

Test every pair of start and end states in [BR03](../product/business-rules.md#br03-booking-state-machine) for each role. Verify only permitted edges, manager confirmation without payment, actual completion, and retained history for terminal states. Race cancellation with acceptance using one version. Assert one winner, one transition event and consistent owner timelines.

### T14 Customer records

Seed distinct customer histories. Compare C01 totals, recent statuses and next event with C03 rows. Explore through C02 and open C04. Verify original menu, date, location, count, instructions, prices, progress, payment controls and C05 references. Empty accounts display a clear next action.

### T15 Profile changes

Update customer name, image, basic details and contact. Update manager personal data, business name, description, phone, address and image. Verify reload, field errors, media ownership, verified identity change and rejection of role changes from profile forms.

### T16 Package lifecycle

Create a package with all fields, multiple embedded rows and optional item images. Edit pricing, cover and rows. Read the complete list and status. Reject invalid category, nonpositive rate, empty menu and another manager's edit. Check archive safety and absence of a separate menu route.

### T17 Manager operations

Verify M01 counts, M03 request columns and detail, availability decision, M04 upcoming, ongoing and completed groups and M05 totals. Compare own records to database fixtures. Try changing another business's event, individual rate or Paid flag. All must fail.

### T18 Account administration

Search customers by name and email and inspect details. Promote eligible accounts to Manager and Admin. List managers, associated packages and bookings, suspend and reactivate. Verify audit records, stale token rejection, handling of outstanding work and deactivation effects on public listings.

### T19 Moderation and categories

Create, read, edit and delete valid categories with image or icon. Reject a duplicate or unsafe referenced deletion. Search and filter across businesses, inspect menus, correct a package, hide it and archive it. Verify a manager cannot override moderation or destroy booking evidence.

### T20 Booking oversight

Combine customer name, manager, date, payment state and booking state filters and compare exact results. Open details, record a report and a suspected fraud case, assign, resolve and read the history. Ensure no case action manually settles a payment.

## Payments, analytics and AI

### T21 Checkout eligibility

For each booking and payment state and actor, compare visible action with the API. Only the owner of a completed outstanding booking with no open attempt may start checkout. Assert one unique merchant ID and the exact snapshot total. Reject early, manual, partial, excess and duplicate collection.

### T22 Gateway verification

Exercise sandbox success, failure, cancellation and verification delay. Test a browser success return without validation, mismatched transaction, amount or currency, unknown merchant, high-risk flag and provider outage. Only independently verified matching evidence can commit Paid and issue a receipt.

### T23 Replay and recovery

Simulate two simultaneous keys, duplicate IPN, delayed return, out-of-order events, timeout after session creation, browser closure and database failure after provider success. Reconcile by merchant ID. Assert one open attempt maximum, one durable success, one notice and one gross entry. Confirmed failure allows a full retry. Ambiguous outcomes remain held.

### T24 Transaction history

Compare customer, manager and Admin history with attempts. Ensure references, party names, methods, amounts, statuses, detail and totals match scope. Include Completed with zero attempts, verified failure, retried success and verified refund. No refunded booking reopens. A balance without an attempt has no fabricated transaction ID.

### T25 Aggregation fixtures

Load the [reference dataset](#reference-dataset-for-t25). Compare API values to expected counts and sums. Confirm database pipelines and scope predicates. Check local month boundaries, status distribution, accepted popularity, per-manager totals, refunds, zero-data periods and chart/table parity.

### T26 Assistant grounding

Ask FeastWeave Assistant about a birthday, 80 guests and BDT 40,000. Include one match at BDT 500, one over budget, a 100-guest minimum, hidden and inactive offers. Assert actual IDs, correct estimates, relevant food preferences, menu combinations and factual booking, service and payment answers. Never promise availability.

### T27 Assistant failures

Test missing constraints, no matches, rate limit, timeout, unrecognized IDs, invented prices and untrusted content in descriptions. Recheck recommended packages after a concurrent change. Verify conversational loading, absence of credentials and private records in model context, safe fallback and retry. No booking is created.

## Communication and experience

### T28 Review and notifications

Verify request receipt, acceptance or rejection, dashboard progress, payment success, failure feedback and duplicate delivery handling. Submit a valid review after Completed and Paid. Reject early, duplicate or cross-owner reviews. Verify only public-eligible reviews become testimonials.

### T29 Forms and system states

Check every form through UI and API for required values, types, bounds, invalid IDs, extra fields, error placement and retained input. Exercise slow sign-in, pending writes, payment verification, empty lists, API outage, unexpected failure, 404, denied access, return home, success feedback and cancelled destructive dialogs.

### T30 Responsive accessibility

Test at 320, 390, 680, 681, 768, 950, 951, 1024 and 1440 CSS pixels, landscape and zoom. Complete a booking with keyboard alone. Check focus, drawer, dialog return, form errors, screen-reader announcements, chart equivalents, table actions, touch sizes, overflow, text contrast and reduced motion.

### T31 Visual consistency

Compare public and dashboard screens with the [screen catalogue](../design/screens.md) and [design system](../design/design-system.md). Check the wordmark, type, spacing, palette, button states, card and image dimensions, shadows, corners, full-width dashboard and X icon. Test hover, focus, scroll and reduced motion.

## Extensions

Run the following cases for each enabled [extension](../product/requirements.md#s22-extensions).

### T32 Booking summary PDF

Download an authorized summary before and after payment. Match snapshot values after catalogue changes. Block unaccepted and foreign IDs. No editable monetary terms or misleading receipt.

### T33 Email delivery

Send the request acknowledgement, manager decision and payment receipt to a test inbox. Simulate delivery failure and replay. One intended message per recipient and event. No payment mutation or disclosure to another user.

### T34 Saved packages

Save twice, reload, remove twice and check a second account. Archived offers remain unavailable and no cross-account results appear.

### T35 Manager calendar

Check the manager calendar across month and local date boundaries. Include own confirmed events and exclude rejected, cancelled and unrelated work. Open the correct event from each entry.

## Operational checks

### T36 Configuration and media

Inspect server configuration and client bundle for secrets and private environment values. Test avatar, category, package and dish uploads. Check wrong-owner attachments, mismatched file types, invalid sizes, protected historic imagery and unavailable ImgBB. Check redacted logs, effective unique indexes, backup recovery and gateway reconciliation.

### T37 Booking regression

Use separate customer, manager and Admin sessions. Book 100 guests at BDT 500 each, then change the catalogue price. Confirm the customer and manager still see BDT 50,000. Accept and deliver the event, verify that checkout opens only after completion and settle through the payment sandbox. Replay the notification. Confirm one receipt, one revenue entry and no remaining balance in all relevant views.

## Exit criteria

1. Run linting, type checks, tests and production builds for the client and API. Record commands, versions, environment and failures. Identify skipped or unavailable checks.
2. Exercise the [release scope](../product/overview.md#release-scope) and each enabled extension. Link results to test IDs and include the steps to reproduce any failures.
3. Treat cross-account access, role escalation, leaked secrets, changed historical terms, duplicate or early charges, unverifiable payments and broken deployment as release blockers. Retest fixes and nearby workflows.
4. Review accessibility, browser behavior and real provider integration manually where automation lacks evidence. Store evidence without credentials, private event data or raw payment details. Keep unresolved findings visible.
