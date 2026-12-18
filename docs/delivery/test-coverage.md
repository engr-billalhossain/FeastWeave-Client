# Test coverage by feature

Use the feature links to open the [requirements](../product/requirements.md). Each row connects a business outcome with [user stories](../product/user-stories.md) and planned [test cases](test-plan.md). Record pass or fail against a specific build and environment when the tests run.

## Discovery and access

| Feature | Expected result | Stories | Tests |
| --- | --- | --- | --- |
| [Navigation](../product/requirements.md#s02-public-shell-and-navigation) | The header, footer and role menu take users to permitted destinations across screen sizes. | [U01](../product/user-stories.md#u01-navigate-the-service) · [U28](../product/user-stories.md#u28-use-any-screen-size) | [T03](test-plan.md#t03-navigation-and-footer) · [T30](test-plan.md#t30-responsive-accessibility) |
| [Home](../product/requirements.md#s03-home) | Published offers and eligible reviews load from the service. Empty sections leave discovery and partner contact usable. | [U02](../product/user-stories.md#u02-find-an-event-category) | [T04](test-plan.md#t04-landing-sections) · [T31](test-plan.md#t31-visual-consistency) |
| [Package search](../product/requirements.md#s04-package-discovery) | The server filters the full catalogue before sorting and paging. Page totals, ties and reset behavior stay consistent. | [U03](../product/user-stories.md#u03-compare-published-packages) | [T05](test-plan.md#t05-backend-discovery) |
| [Package details](../product/requirements.md#s05-package-details) | The complete menu, guest minimum and rate match the published offer. Sign-in returns to the selected package. | [U04](../product/user-stories.md#u04-inspect-an-included-menu) · [U06](../product/user-stories.md#u06-return-to-a-private-page) | [T06](test-plan.md#t06-package-detail) · [T08](test-plan.md#t08-sessions-and-google) |
| [Registration and sessions](../product/requirements.md#s06-identity-and-sessions) | Both registration paths create customers. Refresh preserves active sessions and logout revokes access. | [U05](../product/user-stories.md#u05-create-a-customer-account) · [U06](../product/user-stories.md#u06-return-to-a-private-page) | [T07](test-plan.md#t07-registration) · [T08](test-plan.md#t08-sessions-and-google) |
| [Authorization](../product/requirements.md#s07-authorization-and-ownership) | The API rejects invalid tokens and denies actions outside the current role or business, including access through changed identifiers. | [U07](../product/user-stories.md#u07-keep-another-account-private) · [U17](../product/user-stories.md#u17-control-manager-access) | [T09](test-plan.md#t09-token-rejection) · [T10](test-plan.md#t10-role-and-ownership-boundaries) · [T18](test-plan.md#t18-account-administration) |

## Bookings and operations

| Feature | Expected result | Stories | Tests |
| --- | --- | --- | --- |
| [Customer workspace](../product/requirements.md#s08-customer-workspace) | The dashboard, booking details, profile and history reflect the same customer and retain historical prices. | [U09](../product/user-stories.md#u09-track-or-cancel-a-request) · [U10](../product/user-stories.md#u10-understand-my-spending) · [U11](../product/user-stories.md#u11-maintain-my-profile) | [T14](test-plan.md#t14-customer-records) · [T15](test-plan.md#t15-profile-changes) · [T24](test-plan.md#t24-transaction-history) |
| [Booking creation](../product/requirements.md#s09-booking-requests) | The server enforces eligibility, locks the rate and menu, rejects stale terms and returns one booking on retry. | [U08](../product/user-stories.md#u08-request-an-event) | [T11](test-plan.md#t11-booking-validation) · [T12](test-plan.md#t12-price-integrity-and-history) |
| [Service progress](../product/requirements.md#s10-decisions-and-service-progress) | Only one decision wins a race. Valid stages advance in order and checkout opens after delivery. | [U09](../product/user-stories.md#u09-track-or-cancel-a-request) · [U13](../product/user-stories.md#u13-decide-a-request) · [U14](../product/user-stories.md#u14-deliver-a-confirmed-event) | [T13](test-plan.md#t13-booking-transitions) · [T17](test-plan.md#t17-manager-operations) · [T21](test-plan.md#t21-checkout-eligibility) |
| [Packages and menus](../product/requirements.md#s11-packages-and-embedded-menus) | A manager edits only their own packages. Menu changes and archiving preserve earlier bookings. | [U12](../product/user-stories.md#u12-publish-and-maintain-a-package) | [T10](test-plan.md#t10-role-and-ownership-boundaries) · [T12](test-plan.md#t12-price-integrity-and-history) · [T16](test-plan.md#t16-package-lifecycle) |
| [Manager workspace](../product/requirements.md#s12-manager-workspace) | Upcoming work, progress, receipts and business details belong to the signed-in manager. | [U13](../product/user-stories.md#u13-decide-a-request) · [U14](../product/user-stories.md#u14-deliver-a-confirmed-event) · [U15](../product/user-stories.md#u15-manage-my-business) · [U16](../product/user-stories.md#u16-reconcile-my-revenue) | [T15](test-plan.md#t15-profile-changes) · [T17](test-plan.md#t17-manager-operations) · [T24](test-plan.md#t24-transaction-history) |
| [Account administration](../product/requirements.md#s13-account-administration) | Only an authorized administrator can promote or suspend accounts. Access changes take effect immediately. | [U17](../product/user-stories.md#u17-control-manager-access) · [U18](../product/user-stories.md#u18-manage-customers) | [T10](test-plan.md#t10-role-and-ownership-boundaries) · [T18](test-plan.md#t18-account-administration) |
| [Catalogue moderation](../product/requirements.md#s14-catalogue-moderation) | Visibility restrictions survive manager edits. A referenced category cannot be removed accidentally. | [U19](../product/user-stories.md#u19-moderate-packages-and-categories) | [T19](test-plan.md#t19-moderation-and-categories) |
| [Booking oversight](../product/requirements.md#s15-booking-oversight) | Combined filters find the intended booking. Resolving a case preserves the payment record. | [U20](../product/user-stories.md#u20-investigate-a-booking) | [T20](test-plan.md#t20-booking-oversight) |

## Settlement and reporting

| Feature | Expected result | Stories | Tests |
| --- | --- | --- | --- |
| [Checkout](../product/requirements.md#s16-payments-and-settlement) | A completed booking can settle once for its full stored amount. Replayed callbacks and uncertain outcomes cannot cause another charge. | [U22](../product/user-stories.md#u22-pay-for-completed-service) · [U23](../product/user-stories.md#u23-recover-from-interrupted-checkout) | [T21](test-plan.md#t21-checkout-eligibility) · [T22](test-plan.md#t22-gateway-verification) · [T23](test-plan.md#t23-replay-and-recovery) · [T37](test-plan.md#t37-booking-regression) |
| [Transaction history](../product/requirements.md#s17-history-and-revenue) | Customers, managers and administrators see the appropriate attempts, reversals and outstanding balances, including bookings with no payment attempt. | [U10](../product/user-stories.md#u10-understand-my-spending) · [U16](../product/user-stories.md#u16-reconcile-my-revenue) · [U21](../product/user-stories.md#u21-audit-transactions) | [T14](test-plan.md#t14-customer-records) · [T24](test-plan.md#t24-transaction-history) · [T25](test-plan.md#t25-aggregation-fixtures) |
| [Analytics](../product/requirements.md#s18-analytics) | Scoped database aggregates reconcile monthly receipts, status counts, popular packages and outstanding balances with the reference data. | [U16](../product/user-stories.md#u16-reconcile-my-revenue) · [U21](../product/user-stories.md#u21-audit-transactions) · [U27](../product/user-stories.md#u27-read-the-dashboards) | [T10](test-plan.md#t10-role-and-ownership-boundaries) · [T25](test-plan.md#t25-aggregation-fixtures) |
| [FeastWeave Assistant](../product/requirements.md#s19-feastweave-assistant) | Suggestions respect guest count and budget, reference live offers and handle missing context or provider errors safely. | [U24](../product/user-stories.md#u24-recommend-a-package) | [T26](test-plan.md#t26-assistant-grounding) · [T27](test-plan.md#t27-assistant-failures) |
| [Notifications and reviews](../product/requirements.md#s20-reviews-and-communication) | Each event produces one notice per recipient. Only the owner of a completed, paid booking can post a review. | [U25](../product/user-stories.md#u25-review-a-service) · [U26](../product/user-stories.md#u26-stay-informed) | [T28](test-plan.md#t28-review-and-notifications) · [T37](test-plan.md#t37-booking-regression) |

## Release quality

| Feature | Expected result | Stories | Tests |
| --- | --- | --- | --- |
| [Deployment](../product/requirements.md#s01-platform-and-delivery) | The deployed client and API complete the booking journey. Direct links, callback routing, uploads and private configuration work in the target environment. | [U30](../product/user-stories.md#u30-verify-a-release) | [T01](test-plan.md#t01-release-inventory) · [T02](test-plan.md#t02-live-deployment) · [T36](test-plan.md#t36-configuration-and-media) · [T37](test-plan.md#t37-booking-regression) |
| [Accessibility and recovery](../product/requirements.md#s21-experience-and-recovery) | Forms retain input, controls work by keyboard and touch, and screens communicate waiting, empty and error states. | [U28](../product/user-stories.md#u28-use-any-screen-size) · [U29](../product/user-stories.md#u29-recover-from-errors) | [T29](test-plan.md#t29-forms-and-system-states) · [T30](test-plan.md#t30-responsive-accessibility) · [T31](test-plan.md#t31-visual-consistency) |

## Extensions

| Feature | Expected result | Stories | Tests |
| --- | --- | --- | --- |
| [Booking summary PDF](../product/requirements.md#s22-extensions) | An owner downloads the original terms and current payment status for an accepted booking. | [U31](../product/user-stories.md#u31-download-a-booking-summary) | [T32](test-plan.md#t32-booking-summary-pdf) |
| [Email updates](../product/requirements.md#s22-extensions) | Retries deliver each booking or payment notice once to its intended recipient. | [U32](../product/user-stories.md#u32-receive-email-updates) | [T33](test-plan.md#t33-email-delivery) |
| [Saved packages](../product/requirements.md#s22-extensions) | Saved offers persist across sessions and respect current availability. | [U33](../product/user-stories.md#u33-save-a-package) | [T34](test-plan.md#t34-saved-packages) |
| [Manager calendar](../product/requirements.md#s22-extensions) | The correct local date opens an upcoming confirmed event for the current manager. | [U34](../product/user-stories.md#u34-plan-upcoming-events) | [T35](test-plan.md#t35-manager-calendar) |

## Choosing regression tests

- For permission changes, include [token verification](test-plan.md#t09-token-rejection) and [ownership checks](test-plan.md#t10-role-and-ownership-boundaries) for every affected role.
- For changes to prices, booking states or payments, run the [booking regression](test-plan.md#t37-booking-regression) and compare the [reporting dataset](test-plan.md#reference-dataset-for-t25) with the dashboard.
- For shared component changes, check the [responsive layouts](../design/design-system.md#responsive-compositions) and all affected [screens](../design/screens.md).
