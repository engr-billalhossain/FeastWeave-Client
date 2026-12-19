# FeastWeave design system

**Great Food. Seamless Events.**

Use generous food photography and editorial type to help visitors choose a menu. In the dashboard, give priority to dates, people, amounts and the next permitted action.

The [screen catalogue](screens.md) covers navigation and interactions for visitors, customers, managers and administrators. Use the same components, state labels and focus behavior throughout the product.

## Try the components

Run `npm run dev` in the client and open the [component library](http://localhost:3000/dev/design-system). Press `/` to search, select a family or use the code button on any card to copy a React example. On phones the filter opens a bottom drawer. Enter a guest count and choose **Book now** to preview the total. Examples use local state and make no booking requests.

[Foundations](http://localhost:3000/dev/design-system#foundations) shows copyable colors, type and spacing. [Motion](http://localhost:3000/dev/design-system#motion) lets you replay animations and check your system preference. The [showcase route](../../src/app/dev/design-system/page.tsx) imports the gallery only in development. Production serves a 404 and omits the navigation link and [sample artwork](showcase-artwork.md).

## Color and contrast

The following ratios were calculated from the specified solid sRGB values. Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA as the proposed accessibility target. Check normal text at 4.5 to 1, large text at 3 to 1 and relevant control boundaries and graphical cues at 3 to 1. Retest actual interactive states, imagery and overlays in the browser.

| Token | Hex | Usage | Contrast guidance |
| --- | --- | --- | --- |
| Forest | `#173F35` | Logo, primary action, dashboard rail | White on forest 11.67 to 1 |
| Deep forest | `#10372E` | Primary hover and code samples | Use ivory text |
| Warm ivory | `#FAF7F0` | Page canvas | Use ink or forest text |
| Champagne | `#EBD4A4` | Secondary action and accents on forest | Forest on champagne 8.05 to 1 |
| Champagne ink | `#2D3729` | Secondary action label | 8.57 on champagne |
| Gold | `#86622D` | Small accents on light surfaces | 5.17 on ivory |
| Sage | `#E8EFE8` | Quiet panels, selected surfaces | Use forest or muted text |
| Ink | `#202A27` | Body copy | 13.80 on ivory |
| Muted foreground | `#55655E` | Metadata, descriptions and placeholders | 6.16 on white and 5.76 on ivory |
| Surface | `#FFFFFF` | Cards, forms and popovers | Leave space between sections |
| Divider | `#E3E2D9` | Decorative separation | 1.30 on white. Use a stronger edge for controls. |
| Control edge | `#75857E` | Essential field outlines | 3.88 on white and 3.63 on ivory |

Use a two-tone focus ring with a white gap and dark forest outer edge so one edge remains visible on dark and light backgrounds. Maintain underline or another non-color cue on inline links.

| Status | Foreground and surface | Meaning |
| --- | --- | --- |
| Success | `#245B45` on `#E3EFE6` | Active, Completed, Paid |
| Waiting | `#774713` on `#FAEDD3` | Pending, Preparation, Awaiting Payment |
| Progress | `#315782` on `#E6EEF8` | Confirmed, In Progress, verification underway |
| Attention | `#A33B32` on `#FCE9E6` | Inactive, Rejected, Cancelled, Failed |
| Neutral | `#55655E` on 6% ink over a light surface | Archived, Refunded, no payment due |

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

The [Tailwind theme](../../src/app/globals.css) defines semantic utilities such as `bg-background`, `text-primary`, `border-input`, `shadow-card`, `editorial` and `eyebrow`. Import the [shadcn/ui components](../../src/components/ui) from individual modules. Use `className` for layout and variants for meaning.

```tsx
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function GuestForm() {
  return (
    <form className="grid gap-4">
      <Field label="Guests" description="Minimum 50 people">
        <Input name="guests" type="number" min={50} required />
      </Field>
      <Button type="submit">Review estimate</Button>
    </form>
  );
}
```

- `Button` defaults to `type="button"`. Set `loading` during submission to disable repeat presses. Use `asChild` around a link for navigation.
- Give `Field` one control. It connects the label, hint and error to `Input`, `Textarea`, `Select` or `NumberStepper`. The stepper keeps the raw value as a string so the user can clear it while editing.
- Compose `Card` with its header, title, description, content and footer. Give `Table` a descriptive `label` for the keyboard-scrollable region. Use scoped row headers for identifiers and `Badge` for short status labels.
- Wrap a trigger with `DialogTrigger asChild` or `DrawerTrigger asChild`. Provide a title and description inside the content. Radix handles focus, dismissal and restoration. Drawers open from the right by default or from the bottom with `side="bottom"`.
- Group decorative `Skeleton` elements under one loading announcement. Give `EmptyState` a Lucide icon, a title, an explanation and an optional recovery action.

## Product usage

| Family | Contract |
| --- | --- |
| Public navigation and footer | Stable wordmark, active route, guest and signed-in controls, keyboard menu and current X logo. Use real contact destinations. Keep newsletter enrolment inactive until delivery is available. |
| Buttons and links | Use forest for the primary action, champagne for secondary emphasis, outlines for alternatives and red for destructive actions. Maintain one clear primary action per task. Pair hover with focus and active feedback. Use Lucide for interface icons and accessible names for icon-only actions. |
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

The [Motion for React wrappers](../../src/components/ui/motion.tsx) keep server-rendered content visible. `Reveal` enters once over 200 ms. `Stagger` sequences its `StaggerItem` children 45 ms apart by default. `HoverLift` moves a card up 3 px and `Pressable` scales a native button to 97% over 150 ms. Dialogs fade and scale, and drawers slide over 200 ms using Radix state attributes and Tailwind animation utilities.

The app uses `MotionConfig reducedMotion="user"`. The wrappers listen for live changes with `usePrefersReducedMotion`. The CSS reduced-motion rule disables transitions and keyframe movement, including overlay transitions and skeleton pulses. Keep every control and message available with animation off.

Run `npm test` for [interaction checks](../../test/design-system.test.tsx). In a browser, tab through the controls, check the focus ring on light and dark backgrounds, open a dialog and press Escape to return focus. Switch on reduced motion while the Motion page is open. The examples should stay still and Replay should be disabled.
