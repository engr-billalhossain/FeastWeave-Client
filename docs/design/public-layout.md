# Public layout

The [public route group](../../src/app/\(public\)/layout.tsx) shares a sticky header, a skip link, one main landmark and a footer. Health, development tools and dashboards have independent layouts. Add destinations and update the public contact channels in [public-site.ts](../../src/lib/public-site.ts).

The desktop navigation highlights exact pages and related package detail routes. Below 64 rem, open the drawer to reach the same links and account actions. Escape returns focus to the trigger. At desktop width the drawer closes. Reduced motion keeps the active marker and removes its movement.

## Better Auth integration

Open the [development preview](http://localhost:3000/dev/navigation) to exercise guest, loading, Customer, Manager and Admin views. Its identity and logout are local to that page. The public layout defaults to signed out. Login and Register have informational pages until the identity service is connected. No page currently accepts credentials.

1. In a client component, combine Better Auth’s session result, the current active account role from [the API](../engineering/api-contracts.md#identity-and-profiles), and a function that calls the auth client’s sign-out method. Pass them to [navigationSession](../../src/lib/navigation-session.ts) and supply the result to `PublicNavbar` through its `session` prop. Keep the role tied to the resolved user. Clear it when the user changes.
2. While the session or role is pending, the header reserves space and hides account actions. The menu only receives the display name, email, optional avatar and role. Logout waits for a successful sign-out before clearing the query cache and refreshing the router. An error preserves the menu and offers a retry.
3. [Dashboard routes](../../src/app/dashboard) currently redirect known role paths to Login with an internal return destination. Replace this fallback with a verified server-side session and role check when workspaces ship. Check permissions again in Express.

[Interaction tests](../../test/public-navigation.test.tsx) cover links, drawer focus, role destinations, logout recovery, contacts and inactive newsletter controls. Run `npm test` and follow [T03](../delivery/test-plan.md#t03-navigation-and-footer) and [T30](../delivery/test-plan.md#t30-responsive-accessibility) for browser checks.

## Footer and artwork

The email and phone links open the visitor’s mail and dialer apps. Facebook and LinkedIn use the supplied destinations. The [X logo](https://about.x.com/en/who-we-are/brand-toolkit) uses the [Font Awesome X icon](https://fontawesome.com/icons/x-twitter?f=brands&s=solid). The share link sends only the public site origin and the tagline to the post composer when opened. Newsletter controls are disabled until a delivery endpoint exists.

Home and About use [wedding-table.webp](../../src/assets/wedding-table.webp), created with the built-in ImageGen tool and encoded as WebP. This is illustrative artwork for the site. Published packages should use the caterer’s own approved photographs.

<details>
<summary>Final image prompt</summary>

> Use case: photorealistic-natural. Asset type: one edge-to-edge square editorial food photograph for a Bangladeshi premium catering website, with no graphics and no text. A breathtaking lavish yet intimate real Bangladeshi wedding banquet tablescape, photographed in luminous warm late-afternoon light slightly from above at 40 degrees, as if a seated guest were looking at an irresistible welcoming meal. HERO foreground at center is a large, shallow, elegant, antique golden brass platter brimful of saffron rice polao, tender browned glossy spiced chicken roast pieces, caramelised onions, cashews, a few tiny fresh mint and cilantro leaves on top. Everything looks freshly cooked and remarkably delicious, with rich textures and sharply detailed distinct grains of rice. Beautiful background, upper third: inviting layers of elegant glass stemware, a low graceful arrangement of white and blush roses with green foliage, warm soft candle bokeh. Around the sides of the main platter, artfully cropped: small exquisite brass dishes of cucumber and tomato salad, a bit of creamy raita, copper bowl of red curry, soft forest green folded napkin at the lower right and a golden serving spoon on pale ivory linen. High-end food styling, very natural, generous but composed. Directional sunlight from upper left with delicate shadows, hints of luminous highlights on real glass and brass, warm white, amber, fresh emerald palette. Full-frame professional food photography, 50mm, shallow depth of field so the platter and food pop out and flowers softly blur. Keep the focus on the sumptuous main platter: large and clearly visible in the center and lower part. Square 1:1 composition with food in the center, suitable for a rounded upper crop. No illustration, no collage, no arch or border, no watermark, no typography, no lettering or signs, no people.

</details>
