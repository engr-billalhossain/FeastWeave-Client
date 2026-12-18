# FeastWeave design system

**Great Food. Seamless Events.**

Use generous food photography and editorial type to help visitors choose a menu. In the dashboard, give priority to dates, people, amounts and the next permitted action.

The [screen catalogue](screens.md) covers navigation and interactions for visitors, customers, managers and administrators. Use the same components, state labels and focus behavior throughout the product.

## Color and contrast

The following ratios were calculated from the specified solid sRGB values. Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA as the proposed accessibility target. Check normal text at 4.5 to 1, large text at 3 to 1 and relevant control boundaries and graphical cues at 3 to 1. Retest actual interactive states, imagery and overlays in the browser.

| Token | Hex | Usage | Contrast guidance |
| --- | --- | --- | --- |
| Forest | `#173F35` | Logo, primary action, dashboard rail | White on forest 11.67 to 1 |
| Terracotta | `#B64F2B` | Editorial accents and campaign action | White on terracotta 5.07, terracotta on cream 4.74 to 1 |
| Cream | `#FAF7F0` | Public page canvas | Use ink or forest text |
| Sage | `#E8EFE8` | Quiet section backgrounds, selected surfaces | Use forest or dark secondary text |
| Ink | `#202A27` | Main text and headings | Ink on cream 13.80 to 1 |
| Secondary | `#64736D` | Metadata on white or cream | 4.98 on white and 4.66 on cream |
| Surface | `#FFFFFF` | Cards, form panels and table surfaces | Keep genuine whitespace between sections |
| Divider | `#E0E5DF` | Decorative separation | 1.28 on white. Use a stronger edge when necessary to identify a field. |
| Dark secondary, proposed | `#55655E` | Metadata on sage | 5.26 on sage. Standard secondary gives only 4.26. |
| Control edge, proposed | `#75857E` | Essential field outlines | 3.88 on white and 3.32 on sage |

Terracotta text on sage is 4.33 to 1. Use forest for normal-sized links on sage. Use a two-tone focus ring with a white gap and dark forest outer edge so one edge remains visible on dark and light backgrounds. Maintain underline or another non-color cue on inline links.

| Status | Foreground and surface | Meaning |
| --- | --- | --- |
| Success | `#245B45` on `#E8EFE8` | Active, Completed, Paid |
| Waiting | `#774713` on `#F7E9D7` | Pending, Preparation, Awaiting Payment |
| Progress | `#335E91` on `#E6EEF8` | Confirmed, In Progress, verification underway |
| Attention | `#A33B32` on `#FCE9E6` | Inactive, Rejected, Cancelled, Failed |
| Neutral | `#55655E` on `#FFFFFF` | Archived, Refunded, no payment due |

Use text and an accessible symbol alongside color. Show booking and payment as distinct labels. A Completed badge cannot imply a Paid balance.

## Type, space and imagery

- Use Playfair Display for editorial headings, Manrope for brand and section headings and Inter for controls, tables and body. Fall back to Georgia and system sans-serif. Consider Hind Siliguri for Bangla localization. Verify the ৳ glyph.
- Use 44–76 px desktop hero text, 28–42 px section titles, 19–24 px card headings, 14–16 px body and 12–13 px metadata. Scale the hero toward 38 px on phones. Keep body line height near 1.55 and headings near 1.15. Use tabular figures for currency and aligned totals.
- Space on a 4 px base with steps 4, 8, 12, 16, 20, 24, 32, 40, 48 and 64. Controls use 8 px corners, cards 12–16 px and a subtle shadow. Keep controls at least 44 × 44 px by design.
- Use licensed, relevant event and food images and real package photography. Keep card covers at 3:2, a consistent menu thumbnail crop and a defined fallback area. Preserve subject focus. Add meaningful alt text or an empty alternative for decorative imagery. Avoid excessive gradients and visual clutter.

## Responsive compositions

| Surface | Small, up to 680 px | Medium, 681–950 px | Wide, above 950 px |
| --- | --- | --- | --- |
| Public layout | 16–18 px gutters, compact menu, stacked hero | 24 px gutters, compact hero, wrap or collapse links before overflow | Centered content up to 1250 px with 40 px gutters, split hero and arched image |
| Discovery | One package card per row, filter sheet, full-width action | Two columns with wrapping filters | Three equal package columns, five category tiles and visible filters |
| Detail and request | One column, price and minimum visible before submit | Stack if a summary would crowd the form | Wider content plus sticky summary clear of the header |
| Dashboard | Accessible drawer, compact KPI grid and full-width main | Narrow rail or drawer, two-column KPIs | Persistent rail, header, profile, full-width workspace and chart pairs |
| Tables and charts | Prioritized columns or labeled scroll region with reachable actions, table equivalent for charts | Wrap filters and limit chart labels | Search and filters above a consistent table, aligned numeric columns |

Test each breakpoint at the widths in the [responsive accessibility plan](../delivery/test-plan.md#t30-responsive-accessibility) and under zoom. Avoid page-level horizontal overflow. A scrollable table must expose its purpose and scroll access to a keyboard.

## Reusable components

| Family | Contract |
| --- | --- |
| Public navigation and footer | Stable wordmark, active route, guest and signed-in controls, keyboard menu and current X logo. Use real contact destinations. Keep newsletter enrolment inactive until delivery is available. |
| Buttons and links | Forest primary, outlined secondary, terracotta campaign and danger action. Maintain one clear primary action per task. Pair hover with focus and active feedback. Use Lucide for interface icons and accessible names for icon-only actions. |
| Package and menu cards | Equal width and height within the grid, consistent image slots, meaningful titles, readable descriptions, aligned bottom prices and actions. Show rate and minimum together. Allow text growth without hiding essential data. |
| Form fields and menu editor | Visible labels, required indicators, hints and associated errors. Maintain typed values. Focus the first error and announce changes when menu rows are added or removed. |
| Booking timeline and price summary | Distinguish current, past and future with text. Show terminal cancellation or rejection explicitly. Label a preview “Estimated total” and a stored amount “Booking total”. |
| Analytics | Label period, unit, scope, received amount and outstanding amount. Use Recharts plus a concise equivalent table. Empty series show an explanation. |
| Dialogs and notifications | Use shadcn/ui dialog primitives with a named title, safe initial focus, Escape, focus containment and restoration. Confirm cancellation, deletion, suspension and promotion. Use Sonner plus durable inline feedback. |
| Assistant | Labeled opener, close and send controls, transcript, progress indicator and grounded package cards. Keep the composer clear of the mobile keyboard. Closing restores focus. |

## Feedback and motion

| Situation | Waiting | Empty or failure | Success |
| --- | --- | --- | --- |
| Search | Card skeletons, preserve filters | “No packages match these filters.” Offer Clear filters or Retry on network failure. | Announce result count and current page. |
| Login and forms | Busy submit button, prevent duplicate requests | Field errors, safe credential feedback, retry | Announce save and navigate only after confirmation. |
| Booking | Hold the submitted intent | “This package changed. Review the latest price and menu.” | Show reference, fixed total and current stage. |
| Checkout | “We’re verifying your payment.” | For unknown outcomes, offer payment history. For confirmed failure, offer a full retry. | Show Paid and the verified transaction ID. |
| Assistant | Announce generation once | Clarify constraints, explain no match or link to packages during outage | Show actual menu links with price and minimum. |
| Dashboard | Table and KPI skeletons | Show Explore, Create or Reset filters where permitted | Refresh the affected row and announce the new status. |

Use Motion for React for a short section reveal, menu opening, small card lift and timeline step feedback. Aim for 150–250 ms with ease-out. Avoid repeated decorative motion, autoplay and animation that delays access. Respect reduced motion by removing transforms, smooth scrolling, shimmer and chart animation. Keep content available without animation. Test focus visibility, logical order, screen-reader announcements and keyboard escape on every overlay.
