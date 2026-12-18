# Business rules

**The booking total is fixed when the customer requests service.** The server multiplies the published rate by the guest count and stores the result with the menu. The manager confirms availability at those terms. The customer pays the full balance after delivery.

Use the same booking reference and total in the [customer workspace](requirements.md#s08-customer-workspace), manager schedule, notifications, checkout and any downloadable summary. Acknowledge the booking request immediately. Issue a payment receipt only after verifying settlement.

## BR01 Identity and access

Anyone can browse. Email and Google registration create a Customer account. Catering businesses can use Contact to request access. An Admin can promote an existing customer to Manager or Admin. An operator provisions the first Admin through a private process.

| Capability | Customer | Catering Manager | Admin | Service boundary |
| --- | --- | --- | --- | --- |
| Browse published packages and use public help | Yes | Yes | Yes | Return public fields only |
| Update personal or business data | Own profile | Own profile and business | View own identity | Changes to access use separate admin actions |
| Maintain packages with embedded menu | No | Own business | Inspect, correct, moderate and remove across platform | No historical edits |
| Maintain categories and authorize users | No | No | Yes | Audit changes and revoke stale authority |
| Submit, read and cancel bookings | Create and view own bookings, cancel while Pending | Read assigned only | Inspect all and manage issues | No customer ID from a form |
| Decide requests and progress service | No | Assigned only | No operational override | Enforce transition and version |
| Initiate checkout | Own eligible booking only | No | No | Generate transaction server-side |
| Record Paid or Refunded | No | No | No | Verified gateway evidence only |
| Read booking and payment history | Own | Own business | Platform | Scope applies to lists, details, search, counts and exports |
| Submit review | Own eligible booking | No | No | One per booking |

The API checks the active account, permitted action and relationship to each record. It applies the same scope to database queries. A name, email, URL or role sent by the client cannot grant access. Deny unknown operations. Deactivating a manager blocks access and hides their listings while preserving booking and audit history. A manager cannot republish content an Admin has blocked.

## BR02 Catalogue and booking terms

1. A published offer has a valid category, active manager, positive fixed rate, positive whole guest minimum and at least one complete embedded item. Show item images when present. An administrative block or archival excludes the package from discovery, new requests and AI results.
2. A manager may change the advertised rate for future business. The server authorizes that edit and validates the value. A customer can send a package ID, observed revision and event input only. Re-read the package and verify the revision and eligibility before accepting.
3. Require a valid event date, venue, event type, contact number and a whole guest count at or above the current minimum. Treat special instructions as plain text. They cannot alter the price, menu or permissions.
4. Use integer BDT minor units, validate configured gateway limits and guard against overflow. `totalMinor = unitPriceMinor × guestCount`. For BDT 500.00 × 100, store 50,000 × 100 = 5,000,000 minor units and display BDT 50,000.00. There are no variable additions.
5. If the offer changed, show the latest terms and ask the customer to confirm them before trying again. On success, freeze the manager, business, package, menu, guest count, rate, currency, total, event details and original revision. A later edit or archival leaves the terms and ownership intact.
6. The manager decides availability. Requests do not automatically reserve exclusive capacity. Package removal uses archival. Category deletion while referenced by a current offer returns a conflict with guidance to reassign or archive it first.

## BR03 Booking state machine

```mermaid
stateDiagram-v2
    state "In Progress" as InProgress
    [*] --> Pending
    Pending --> Cancelled: Customer cancels
    Pending --> Rejected: Manager declines
    Pending --> Confirmed: Manager accepts
    Confirmed --> Preparation: Work starts
    Preparation --> InProgress: Service starts
    InProgress --> Completed: Service delivered
    Cancelled --> [*]
    Rejected --> [*]
    Completed --> [*]
```

| Current | Action and actor | Next | Required effect |
| --- | --- | --- | --- |
| No booking | Customer submits valid request | Pending | Save terms, acknowledge request, no charge |
| Pending | Owning customer cancels | Cancelled | Stop the request, retain history |
| Pending | Assigned manager rejects | Rejected | Notify customer, close request |
| Pending | Assigned manager accepts | Confirmed | Notify customer, add to schedule, no charge |
| Confirmed | Assigned manager starts preparation | Preparation | Update customer timeline |
| Preparation | Assigned manager begins service | In Progress | Record actor and time |
| In Progress | Assigned manager confirms actual delivery | Completed | Open full checkout, identify outstanding balance, notify owner |

All other transitions fail. Store the previous state, next state, actor and timestamp. Match current state, ownership and version in the write. If cancellation and acceptance arrive together, commit one change and return the current state to the other caller. The server never auto-completes by date. A payment does not move an event to a different booking state.

## BR04 Payment and recovery

Keep booking state, the booking's payment summary and individual gateway attempts separate. A request starts with payment **Pending** and no attempt. Only completion makes it payable.

| Booking condition | Payment summary | Display and permitted action |
| --- | --- | --- |
| Pending, Confirmed, Preparation, In Progress | Pending | “Pay after service” with no checkout |
| Rejected or Cancelled | Pending | “No payment due” with no checkout |
| Completed, unpaid with no open attempt | Pending or Failed | “Awaiting Payment” and full payment or retry |
| Completed, open or uncertain attempt | Pending | “Verifying payment” with outstanding balance visible. Block another checkout. |
| Completed, verified success | Paid | Show verified reference and history. No repeat charge. |
| Completed, verified reversal | Refunded | Show reversal and original payment. No new checkout. |

**Awaiting Payment** is a derived condition for Completed with Pending or Failed. It is never an independent payment value. An unfinished attempt can be outstanding without permission to create another attempt. A booking has no transaction ID until checkout starts.

- Generate a unique merchant transaction ID per attempt. Reserve at most one open attempt per booking. Repeat requests with the same idempotency key return the stored outcome or progress. A different key cannot bypass the reservation.
- Initialize SSLCOMMERZ for the stored full amount only. Treat the browser return as a navigation event. Validate gateway evidence server-to-server against the merchant environment, transaction, amount, currency and risk. [Gateway integration guidance](https://developer.sslcommerz.com/index.html) and [order validation](https://sandbox.sslcommerz.com/doc/v4/order-validation.html) define the provider checks.
- On verified success, record one lasting settlement reference, set Paid and create the success notification atomically. An already-validated matching result may reconcile a lost write. A replay after settlement is a no-op.
- A verified failed, expired or cancelled attempt maps to Failed with the reason retained. Permit a fresh full attempt only after the earlier one is conclusively unsuccessful. An uncertain result, conflicting event, high-risk result or validation outage requires reconciliation. Recheck provider evidence before releasing a hold. Never infer failure from closing a tab or a timeout.
- If another provider success conflicts with an existing settlement, flag it for financial investigation, block further charges and avoid a second revenue entry. Retain the success identity after a verified full refund. Refund initiation and partial refunds remain outside scope.

## BR05 Reporting and feedback

- Apply access rules before computing totals. Total bookings include every lifecycle state. Pending, Confirmed and Completed cards count their exact statuses. In service scheduling, upcoming means Confirmed and ongoing combines Preparation and In Progress. Flag overdue events without inventing completion.
- Successful transaction count uses distinct verified settlements. **Gross received** sums full verified payments by verification date. Use the same gross basis for the customer's total paid. Show verified refund amounts separately by reversal date. If displaying net, label it and subtract those refunds exactly once. Outstanding totals come from bookings, never from attempts. Keep archived package identities in historical reports.
- The proposed popularity measure is the number of accepted bookings, including later service stages, grouped by package ID. Exclude rejected, pending and cancelled requests. Resolve ties by stable ID. Show the period and unit on charts.
- Notify on receipt, manager decision, progress and verified payment. Deduplicate by event and recipient. A toast supplements durable dashboard updates. Use separate messages for the booking acknowledgement and the payment receipt.
- The booking owner may leave one review when the booking is Completed and the payment is Paid. Publish only eligible reviews with permission. Keep contact information private.

## Open policy decisions

The [implementation plan](../delivery/implementation-plan.md#open-decisions) identifies when the team needs each decision. The defaults below are proposals.

| Topic | Proposed default | Reason and dependency |
| --- | --- | --- |
| Calendar boundary | BDT and Asia/Dhaka, event date strictly after the local day of the request, service starts no earlier than the event date | Avoid UTC date drift. Same-day bookings and cutoffs need a product decision before validation is finalized. |
| Promotion and deactivation | Require resolution of open commitments before a routine role change. Preserve history. An urgent suspension blocks access immediately and flags affected work for Admin follow-up. | A new role must not silently inherit another tenant's work or leave an outstanding charge unreachable. Agree the recovery procedure before production. |
| Incident handling | Admin can flag, investigate and resolve a case with a reason, and moderate users or content under existing permissions | Opening a case leaves the event state, manager and balance unchanged. |
| Review visibility | Private until explicit permission to publish. Show a public display name only. | Publication consent, moderation and retention rules need a launch decision. |
| Payment exceptions | Hold ambiguous high-risk or duplicate results for reconciliation through provider evidence | Establish an operator escalation path, gateway limits and timeout settings during sandbox integration. |
