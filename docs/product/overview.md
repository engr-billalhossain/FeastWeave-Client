# FeastWeave product overview

An event organizer needs to compare menus, understand the full cost and find out whether a caterer can serve a particular date. A catering team needs one place to review requests, schedule accepted work and follow up on unpaid events.

FeastWeave uses a published rate per guest. A booking locks in that rate and menu. The manager confirms availability, and the customer pays once the service is complete.

## Users and outcomes

| User | Goal | What success looks like |
| --- | --- | --- |
| Event organizer | Compare menus within a budget and reserve service | The organizer sees the guest minimum, complete menu and price before requesting service. Later catalogue edits leave the booking intact. |
| Catering manager | Plan capacity, coordinate service and reconcile receipts | The manager sees their own requests, upcoming events and completed work awaiting payment in separate views. |
| Administrator | Authorize businesses, maintain listings and investigate incidents | An administrator can trace a booking from its original terms to each payment attempt without altering the financial record. |

## From discovery to review

1. A customer planning an event for 100 people finds a package at **BDT 500 per guest**. The listing shows the catering business, menu and minimum guest count. FeastWeave Assistant can help compare offers.
2. The customer enters the event type, date, location, guest count, contact information and instructions. The server checks the current offer, calculates **BDT 50,000**, copies the terms and creates a Pending request. Nothing is charged.
3. While the request is Pending, the customer may cancel it. The manager checks availability and either confirms or rejects the request at the published rate.
4. The manager records Preparation when work begins and In Progress when service starts. After delivery, the manager sets the booking to Completed. The customer follows the timeline and can now pay the full balance.
5. SSLCOMMERZ handles payment. Only a verified matching settlement changes the payment to Paid. A failed attempt leaves the completed booking outstanding. A duplicate notification cannot produce another receipt.
6. The customer can review the completed, paid service. Management dashboards count the verified transaction once. A public testimonial uses only feedback cleared for publication.

## Release scope

| Area | Customer or business outcome | Details |
| --- | --- | --- |
| Discovery | Visitors browse featured menus, search the entire catalogue, filter by category and price, and compare itemized offers. | [Package discovery](requirements.md#s04-package-discovery) |
| Access | Anyone can browse. Customers register with email or Google. Administrators authorize catering partners. | [Permissions](business-rules.md#br01-identity-and-access) |
| Operations | Customers track their bookings. Managers maintain packages and move events through delivery. Administrators handle accounts, categories and incidents. | [User stories](user-stories.md) |
| Settlement | The customer pays the agreed total after delivery. Each party can inspect the payment history they are entitled to see. | [Payment and recovery](business-rules.md#br04-payment-and-recovery) |
| Reporting | Each dashboard shows bookings and verified receipts for the relevant account or business. Administrators see platform totals. | [Analytics](requirements.md#s18-analytics) |
| Assistance | FeastWeave Assistant suggests published packages within budget and explains booking and payment. | [Assistant behavior](requirements.md#s19-feastweave-assistant) |
| Feedback | Customers can review paid, completed bookings. The home page shows only reviews approved for publication. | [Reviews and communication](requirements.md#s20-reviews-and-communication) |

The [extension backlog](requirements.md#s22-extensions) covers downloadable booking summaries, email notifications, saved packages and a manager calendar. Each can ship independently.

## Product boundaries

- A booking uses one published price. Negotiated quotes, booking-specific discounts, deposits, instalments, split payments and manual settlement are outside the payment model.
- Each package owns its menu. Managers edit items in the package editor.
- A published package accepts requests. Only the manager can confirm an event date.
- Transaction history includes verified refunds. Refund initiation, partial refunds, payouts, commissions, tax calculations and dispute arbitration are outside the initial scope.
- Contact and partner enquiries use a support channel. An enquiry grants no account privileges. The footer can describe the newsletter, but subscription delivery is outside the initial scope.

## Measuring outcomes

These are proposed product measures. Collect a baseline before setting targets. Use aggregated data without event addresses, chat text or contact details.

| Question | Calculation | Interpretation |
| --- | --- | --- |
| Can people finish a request? | Distinct bookings created divided by distinct booking forms started in the same cohort | Investigate validation drop-off separately from login redirects. |
| Do managers respond? | Median elapsed time from request creation to confirmation or rejection | Show undecided count beside the median. Exclude customer cancellations. |
| What remains to collect? | Count and sum of Completed bookings with Pending or Failed payment | A processing attempt stays visible. Refunds are reported separately. |
| Can customers settle reliably? | Completed bookings with a verified success divided by completed bookings in a mature cohort | Count bookings once, including retried ones. Report reversals separately. |
| Is advice grounded? | Reviewed suggestions with an eligible package and correct price divided by all suggestions reviewed | Block release if a suggestion invents a price or guarantees availability. |

## Release readiness

Verify the full booking journey on the deployed client and API using separate accounts for each role. Check deep links, expired sessions, interrupted checkout and duplicate payment notifications. Use the [coverage map](../delivery/test-coverage.md) to find the relevant scenarios and the [exit criteria](../delivery/test-plan.md#exit-criteria) to assess readiness.
