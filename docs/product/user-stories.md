# User stories and acceptance criteria

Use the linked [test cases](../delivery/test-plan.md) to verify each outcome. The [coverage map](../delivery/test-coverage.md) groups related stories by feature.

## Discovery and account access

### U01 Navigate the service

As a visitor, I want to know where to start and how to reach a partner.

**Acceptance** — I can reach Services, About, Contact and authentication on a phone. After sign-in, the avatar menu replaces guest actions. Partner contact grants no permissions. [T03](../delivery/test-plan.md#t03-navigation-and-footer)

### U02 Find an event category

As a host, I want to see the booking process and choose an occasion.

**Acceptance** — A category opens the matching results. Featured offers and public reviews reflect actual data. Empty results leave the explanation and both primary actions usable. [T04](../delivery/test-plan.md#t04-landing-sections)

### U03 Compare published packages

As a host, I want to narrow a large catalogue to a manageable shortlist.

**Acceptance** — A search finds a matching package originally beyond the first page. I can combine category and price filters with either price order. Reset restores page one and the total. [T05](../delivery/test-plan.md#t05-backend-discovery)

### U04 Inspect an included menu

As a host, I want to know exactly what guests will receive.

**Acceptance** — I can inspect all food rows, minimum guests, provider and cost before booking. An item without a photo still has a name, description and category. An unpublished offer is unavailable. [T06](../delivery/test-plan.md#t06-package-detail)

### U05 Create a customer account

As a new user, I want to register with email or Google.

**Acceptance** — Both methods create an ordinary customer. Invalid details and duplicate addresses receive useful feedback. Submitting a privileged role never grants it. [T07](../delivery/test-plan.md#t07-registration) · [T08](../delivery/test-plan.md#t08-sessions-and-google)

### U06 Return to a private page

As a returning user, I want to resume work after a reload.

**Acceptance** — A valid session restores the requested permitted page. An expired session prompts login. Logout removes access, including in another previously open tab on its next request. [T08](../delivery/test-plan.md#t08-sessions-and-google)

### U07 Keep another account private

As a user, I want to keep records private across roles and businesses.

**Acceptance** — Changing a booking ID, dashboard path, query or posted owner never reveals another party's records or totals. A deactivated manager loses access. [T09](../delivery/test-plan.md#t09-token-rejection) · [T10](../delivery/test-plan.md#t10-role-and-ownership-boundaries)

## Customer and manager work

### U08 Request an event

As a customer, I want to submit an event with confidence in its cost.

**Acceptance** — I enter a valid date, venue, event type, contact, guests and notes. At BDT 500 for 100 guests the stored total is BDT 50,000. A repeated click creates only one request. If the package changes, I can review the new terms before trying again. [T11](../delivery/test-plan.md#t11-booking-validation) · [T12](../delivery/test-plan.md#t12-price-integrity-and-history)

### U09 Track or cancel a request

As a customer, I want to see the decision and withdraw a pending request.

**Acceptance** — The timeline and status describe the same record. Cancellation requires confirmation and succeeds only from Pending. If the manager acts first, I see the updated state. [T13](../delivery/test-plan.md#t13-booking-transitions)

### U10 Understand my spending

As a customer, I want to distinguish past spending from upcoming costs.

**Acceptance** — My overview, booking detail and payment history agree. Completed unpaid work remains visible after a failed payment. A price change on the live offer leaves history unchanged. [T14](../delivery/test-plan.md#t14-customer-records) · [T24](../delivery/test-plan.md#t24-transaction-history)

### U11 Maintain my profile

As a customer, I want to keep my details current.

**Acceptance** — A valid photo, name and contact change survives reload. Invalid values preserve the previous record. An email change follows the identity verification flow. [T15](../delivery/test-plan.md#t15-profile-changes)

### U12 Publish and maintain a package

As a manager, I want to keep a complete offer in one editor.

**Acceptance** — I can set the price, minimum, imagery, category and multiple menu rows, inspect availability, edit individual items and archive my package. Removing a booked package preserves its full history. [T16](../delivery/test-plan.md#t16-package-lifecycle)

### U13 Decide a request

As a manager, I want to decide whether I can deliver a request.

**Acceptance** — I inspect the customer, venue, date, type, guests, menu, rate and total. I may accept or decline an assigned Pending request once. There is no individual price control. [T13](../delivery/test-plan.md#t13-booking-transitions) · [T17](../delivery/test-plan.md#t17-manager-operations)

### U14 Deliver a confirmed event

As a manager, I want to organize my work by delivery stage.

**Acceptance** — I see upcoming, ongoing and completed events. I advance a confirmed service in order. Only actual completion opens customer payment. I cannot set Paid. [T13](../delivery/test-plan.md#t13-booking-transitions) · [T21](../delivery/test-plan.md#t21-checkout-eligibility)

### U15 Manage my business

As a manager, I want to maintain my business identity.

**Acceptance** — My personal details, business name, description, contact, address and image update in my own account. Another manager's record and historic booking terms stay unchanged. [T15](../delivery/test-plan.md#t15-profile-changes) · [T17](../delivery/test-plan.md#t17-manager-operations)

### U16 Reconcile my revenue

As a manager, I want to distinguish earned amounts from cash received.

**Acceptance** — I can inspect every payment attempt for my business. I see the successful transaction count, amount received and outstanding balance, including completed bookings with no payment attempts. [T24](../delivery/test-plan.md#t24-transaction-history) · [T25](../delivery/test-plan.md#t25-aggregation-fixtures)

## Administration

### U17 Control manager access

As an administrator, I want to authorize catering businesses and suspend access when needed.

**Acceptance** — I can find a manager, inspect their packages and bookings, approve a customer for management, deactivate access and reactivate it. The change is recorded. [T18](../delivery/test-plan.md#t18-account-administration)

### U18 Manage customers

As an administrator, I want to find a customer and grant appropriate responsibilities.

**Acceptance** — Name and email search lead to the correct profile. An explicit confirmation promotes an eligible customer to Manager or Admin. A normal profile edit cannot perform the promotion. [T18](../delivery/test-plan.md#t18-account-administration)

### U19 Moderate packages and categories

As an administrator, I want to maintain trustworthy public listings.

**Acceptance** — I can search and filter all packages, inspect menus, correct information, restrict visibility or remove misleading offers. I can create, edit and delete categories. Referenced categories receive a useful conflict. [T19](../delivery/test-plan.md#t19-moderation-and-categories)

### U20 Investigate a booking

As an administrator, I want to investigate suspicious bookings.

**Acceptance** — Customer search and manager, date, service and payment filters combine. I can read the original terms and record an investigation and resolution without altering a verified payment. [T20](../delivery/test-plan.md#t20-booking-oversight)

### U21 Audit transactions

As an administrator, I want to account for platform transactions.

**Acceptance** — The detail identifies customer, manager, method, amount, status and transaction ID. Pending, Paid, Failed and Refunded are visible. Completed balances without attempts are discoverable separately. [T24](../delivery/test-plan.md#t24-transaction-history)

## Payment and shared experiences

### U22 Pay for completed service

As a customer, I want to pay the full agreed total after service.

**Acceptance** — Before Completed, checkout is absent and direct initiation fails. Afterwards, only I can open checkout for the entire stored amount. A verified match yields a single receipt. [T21](../delivery/test-plan.md#t21-checkout-eligibility) · [T22](../delivery/test-plan.md#t22-gateway-verification)

### U23 Recover from interrupted checkout

As a customer, I want to know what happened if I lost connectivity.

**Acceptance** — If I leave checkout, my next visit shows verification progress, a verified receipt or a conclusive failure. A timeout never prompts a second charge. A confirmed failure permits one new full attempt. [T23](../delivery/test-plan.md#t23-replay-and-recovery)

### U24 Recommend a package

As a customer, I want to ask FeastWeave Assistant about menus within my budget.

**Acceptance** — For a birthday with 80 guests and BDT 40,000, suggestions use eligible offers at or below BDT 500 per person and respect stated preferences. I can ask about payment, see no matches or retry after an outage. [T26](../delivery/test-plan.md#t26-assistant-grounding) · [T27](../delivery/test-plan.md#t27-assistant-failures)

### U25 Review a service

As a customer, I want to share feedback on a delivered service.

**Acceptance** — I can submit a rating and text after a completed, paid booking. The service rejects duplicate and ineligible reviews. My private information never appears on the home page. [T28](../delivery/test-plan.md#t28-review-and-notifications)

### U26 Stay informed

As a customer, I want to learn when an action requires my attention.

**Acceptance** — Receipt, acceptance or rejection, progress and verified payment appear in my dashboard. Replaying one provider notification cannot send two success notices. [T28](../delivery/test-plan.md#t28-review-and-notifications)

### U27 Read the dashboards

As a dashboard user, I want to understand current operations.

**Acceptance** — Each role sees only permitted counts, recent records and appropriate charts. A manager can compare months and popular packages. Admin totals span the platform. Accessible values agree with the graphs. [T25](../delivery/test-plan.md#t25-aggregation-fixtures)

### U28 Use any screen size

As a keyboard or touch user, I want to complete my task on a phone, tablet or desktop.

**Acceptance** — I can reach all controls, labels, menus and table actions. Status is legible without color, dialogs restore focus and my reduced motion preference disables movement. [T30](../delivery/test-plan.md#t30-responsive-accessibility) · [T31](../delivery/test-plan.md#t31-visual-consistency)

### U29 Recover from errors

As a user, I want to recover without losing work.

**Acceptance** — While waiting I see progress. Invalid fields explain what to fix. No results offer a relevant action. Errors allow recovery, and cancelling a confirmation leaves data unchanged. [T29](../delivery/test-plan.md#t29-forms-and-system-states)

### U30 Verify a release

As a release engineer, I want to confirm that the web client and API work together in the target environment.

**Acceptance** — I can identify both deployed versions, refresh authorized routes and complete a booking through verified sandbox payment with separate accounts. If delivery fails, I can identify the affected version and check the recovery procedure. [T01](../delivery/test-plan.md#t01-release-inventory) · [T02](../delivery/test-plan.md#t02-live-deployment) · [T37](../delivery/test-plan.md#t37-booking-regression)

## Extensions

### U31 Download a booking summary

As a customer, I want to download my fixed booking record.

**Acceptance** — An accepted booking exports its original menu, event details, unit price, guest count, total and current payment state. An unpaid summary never claims payment. Other customers are denied. [T32](../delivery/test-plan.md#t32-booking-summary-pdf)

### U32 Receive email updates

As a customer, I want to receive event notices in my inbox.

**Acceptance** — I get one email when the request is received, one for the manager’s decision and one when payment is verified. A delivery retry cannot mutate business state or duplicate a receipt. [T33](../delivery/test-plan.md#t33-email-delivery)

### U33 Save a package

As a customer, I want to return to favorites.

**Acceptance** — Saving twice keeps a single copy. Saved offers persist across sessions and I can remove them. Hidden offers cannot be booked through the wishlist. [T34](../delivery/test-plan.md#t34-saved-packages)

### U34 Plan upcoming events

As a manager, I want to see upcoming commitments by date.

**Acceptance** — The calendar groups my upcoming confirmed events by local date and opens the correct detail. It exposes neither another manager's events nor rejected requests. [T35](../delivery/test-plan.md#t35-manager-calendar)
