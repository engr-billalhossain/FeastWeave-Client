# Screens and routes

Use this guide with the [design system](design-system.md) and [feature requirements](../product/requirements.md). Screen IDs stay the same across design, implementation and testing. A path containing `[id]` refers to a specific package or booking.

## Shared navigation

- **Public header** — The FeastWeave wordmark links home. Show Home, Catering Services, About Us and Contact. Guests see Login and Register. Signed-in users get an avatar menu with their dashboard and Logout.
- **Footer** — Include a short description, quick links, support details, social links including X, copyright and a newsletter section. Keep enrolment inactive until delivery is available.
- **Dashboard** — Use a role-specific sidebar, breadcrumb, notifications, profile and full-width workspace. On narrow screens, move navigation into a keyboard-accessible drawer. Keep table actions within reach.
- **Access** — Resolve the session before displaying private records. Preserve a permitted destination across login. On an expired session, keep the intended return path. Apply the [access rules](../product/business-rules.md#br01-identity-and-access) to links, actions and data.

## Public pages and sign-in

| ID | Screen and route | Content and interaction |
| --- | --- | --- |
| P01 | Home `/` | Pair a full-width food gallery with Explore Catering Services and Become a Partner. Follow with up to five ranked categories, featured packages, four illustrated booking steps, benefits, approved testimonials and a partner invitation. Category links open filtered results. Without active categories, occasion suggestions open name searches. Partner links open Contact. Assistant entry is planned. |
| P02 | Catering services `/packages` | Show the result count, name search, category, price bounds, price sort, Apply, Clear filters and pagination. Use the shared package card. Keep criteria visible while the next page loads. Offer Clear filters when no offers match. |
| P03 | Package details `/packages/[id]` | Show a breadcrumb, photos, name, category, description, full menu with available item images, catering partner and additional information. Keep the minimum, rate, guest estimate and Book This Package together. Guests resume after sign-in. Unavailable offers link back to search. |
| P04 | About `/about` | Pair the company story with event photography. Explain how customers and catering partners use the service and link to the catalogue. |
| P05 | Contact `/contact` | Show support details and a partner enquiry option. The validated form collects name, email, topic and message and prepares a draft in the visitor's email app. It states that nothing has been delivered until the visitor sends that email; a delivery confirmation would require a real service. |
| P06 | Login `/login` | Pair brand artwork with email, password, Google sign-in and a registration link. Preserve the destination on failure. Fall back to the user's dashboard on success. |
| P06a | Forgot password `/forgot-password` | Open from Login. Ask for an email address and give the same inbox instructions for known and unknown accounts. |
| P06b | Reset password `/reset-password` | Open from a Resend link. Check the new password and confirmation, offer a replacement for unusable links and send the user back to Login after success. |
| P07 | Register `/register` | Offer Google or name, email, password and an optional profile photo. Preview the photo locally and upload it after signup. A failed photo upload can be retried in Profile. All accounts start as Customer. |
| P08 | Request service `/book/[id]` | Require a Customer session. Show event type, date, guests, contact, location and instructions alongside the menu and estimated total. Check the minimum and date. If the offer changed, show updated terms for review. On success, show the Pending booking reference and fixed total. |
| P09 | Missing page | Use the custom 404 view for unknown routes and `notFound()` calls. Include a 404 message, Return Home and other useful destinations. |
| P10 | Access denied `/unauthorized` | Explain the access restriction and offer sign-in, Home or support. Keep private record details hidden. A direct visit uses `unauthorized()`, so the response carries a 401 status and `noindex`. |

## Customer workspace

| ID | Route | Content and interaction |
| --- | --- | --- |
| C01 | `/dashboard/customer` | Show total bookings, pending requests, confirmed bookings, completed events and total paid. Include the next event, status distribution and recent bookings with links to details. |
| C02 | `/dashboard/customer/packages` | Reuse P02 search and cards. Open P03 for details and P08 for booking. |
| C03 | `/dashboard/customer/bookings` | List the customer's bookings with package, date, guests, total and separate booking and payment statuses. Provide search, details, progress, eligible actions and payment history. |
| C04 | `/dashboard/customer/bookings/[id]` | Show the original package and menu, event details, instructions, unit price, total, timeline and payments. Offer cancellation while Pending. Use the [payment states](#checkout-and-feedback) for checkout. Enable one review after payment. |
| C05 | `/dashboard/customer/payments` | Show total paid, outstanding completed bookings and payment attempts with reference, amount, method, status and time. Link each attempt to its booking. Include balances with no previous attempt. |
| C06 | `/dashboard/customer/profile` | Edit name, avatar, phone and address. Route email changes through verification. Retain inputs on validation errors and confirm saved changes. |
| C07 | `/dashboard/customer/wishlist` | When enabled, let customers save or remove offers and revisit available packages. Show a discovery link on an empty list. |

## Manager workspace

Every list, count and action is scoped to the manager's business.

| ID | Route | Content and interaction |
| --- | --- | --- |
| M01 | `/dashboard/manager` | Show packages, requests, confirmed bookings, completed events, revenue received and completed events awaiting payment. Include monthly revenue, booking status, recent bookings, popular packages and a create action. |
| M02 | `/dashboard/manager/packages` | Search by package and inspect category, rate, minimum and availability. The editor groups name, description, category, image, price, minimum, additional information and menu rows. Add, edit or remove rows with name, description, food category and optional image. Archiving preserves bookings. |
| M03 | `/dashboard/manager/bookings` | Review the customer, event type, date, location, guests, menu, fixed rate and total. Accept or reject a Pending request. A stale decision reloads the latest state. |
| M04 | `/dashboard/manager/events` | Group upcoming, ongoing and completed events. Open event details to move from Confirmed through Preparation and In Progress to Completed. Completion enables customer checkout. |
| M05 | `/dashboard/manager/payments` | Separate received revenue, successful transaction count and outstanding balances. Open individual attempts by customer, amount, method and status. Payment state is read-only. |
| M06 | `/dashboard/manager/profile` | Edit personal details alongside the business name, description, phone, address and image. |
| M07 | `/dashboard/manager/calendar` | When enabled, group upcoming confirmed events by local date. Each calendar entry opens the corresponding event. |

## Admin workspace

| ID | Route | Content and interaction |
| --- | --- | --- |
| A01 | `/dashboard/admin` | Show customer and manager counts, packages, bookings, completed events and revenue. Include monthly revenue, status distribution, popular packages and recent bookings across the platform. |
| A02 | `/dashboard/admin/managers` | Search by name or email and inspect status, business, packages and bookings. Confirm authorization, activation or suspension with a reason. |
| A03 | `/dashboard/admin/customers` | Show name, email, role, status and profile details. Search and confirm promotion of eligible customers to Manager or Admin. |
| A04 | `/dashboard/admin/packages` | Search and filter across businesses. Inspect package and menu details, correct content, restrict visibility or archive inappropriate listings. Preserve booking history. |
| A05 | `/dashboard/admin/categories` | Edit category names, descriptions and images or icons. Show package counts and confirm deletion. If an active offer uses the category, explain how to reassign or archive the offer. |
| A06 | `/dashboard/admin/bookings` | Combine customer search with manager, date, payment and booking filters. Inspect full details. Log and resolve reports or suspected fraud with a reason and history. |
| A07 | `/dashboard/admin/transactions` | Show receipts, successful transaction count and outstanding balances. Inspect customer, manager, amount, method, time, ID and status for Pending, Paid, Failed and Refunded attempts. |

## Checkout and feedback

The [settlement rules](../product/business-rules.md#br04-payment-and-recovery) determine which action C04 and C05 show. Always display the booking state separately from the payment state.

| Condition | Customer experience |
| --- | --- |
| Service pending or underway | Show the timeline and “Pay after service”. Rejected or cancelled requests show “No payment due”. |
| Completed with an outstanding balance and no open attempt | Show the booking reference, stored total and Pay Full Amount. Redirect to hosted checkout. |
| Verification underway or outcome uncertain | Show “We’re verifying your payment” and a link to history. Keep the outstanding amount visible and prevent a second checkout. |
| Confirmed failure | Explain the failure and offer a full retry when the API permits it. |
| Verified payment | Display Paid, the transaction reference and the receipt. Offer a rating and feedback dialog with separate publication consent. |
| Verified reversal | Display Refunded alongside the original payment. Keep checkout closed. |

When [extensions](../product/requirements.md#s22-extensions) are enabled, offer an owner-only PDF on accepted bookings and send email updates for request receipt, manager decisions and verified payments.

## Shared interactions

- **FeastWeave Assistant** — Provide a floating opener, chat history, event prompt, composer and progress indicator. Show suggestions with actual menu links, guest minimum and price. Offer clarification, a no-match message or a retry as appropriate. Follow the [assistant flow](../engineering/architecture.md#grounded-assistance).
- **Notifications** — Pair transient success and failure feedback with persistent booking updates. Distinguish confirmation of a request from a payment receipt.
- **Dialogs** — Explain the consequence of cancellation, deletion or access changes. Default focus to a safe action and return it to the trigger on close.
- **Waiting and recovery** — Show skeletons for lists, progress for writes, a useful next action for an empty page and a retry for recoverable failures. Preserve entered data and follow the [feedback patterns](design-system.md#feedback-and-motion).
