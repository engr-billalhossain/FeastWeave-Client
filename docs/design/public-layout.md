# Public layout

The [public route group](../../src/app/\(public\)/layout.tsx) shares a sticky header, a skip link, one main landmark and a footer. Health, development tools and dashboards have independent layouts. Add destinations and update the public contact channels in [public-site.ts](../../src/lib/public-site.ts).

The desktop navigation highlights exact pages and related package detail routes. Below 64 rem, open the drawer to reach the same links and account actions. Escape returns focus to the trigger. At desktop width the drawer closes. Reduced motion keeps the active marker and removes its movement.

## Better Auth integration

The [login](http://localhost:3000/login) and [registration](http://localhost:3000/register) pages support email/password and Google. Both use [the same form](../../src/components/auth/auth-form.tsx), React Hook Form, Zod, password visibility controls, accessible errors, Motion and Sonner. On small screens the photograph is hidden to keep the form within reach.

1. [SessionNavbar](../../src/components/auth/session-navbar.tsx) reads Better Auth’s session and the current profile role from Express. The navbar reserves space while loading, then shows guest actions or the avatar menu. The [development preview](http://localhost:3000/dev/navigation) remains isolated from real sessions.
2. [Return destinations](../../src/lib/auth.ts) accept only approved local paths. The login and registration links preserve a valid destination. Google returns to the same auth page. Cancellation shows a retry message. A destination for another role falls back to the signed-in user’s dashboard.
3. [Dashboard entry](../../src/app/dashboard) checks the session on the server without caching. Unauthenticated requests go to Login and mismatched roles go to their own dashboard. The account overview renders only after client confirmation. These pages provide a starting point for the planned workspaces.
4. Logout calls Express, clears the query cache on success and refreshes the route. A failed logout keeps the menu available for retry.

See the [authentication endpoints and configuration](../engineering/api-contracts.md#identity-and-profiles). [Interaction tests](../../test/public-navigation.test.tsx) cover links, drawer focus, role destinations, logout recovery, contacts and inactive newsletter controls. Run `npm test` and follow [T03](../delivery/test-plan.md#t03-navigation-and-footer) and [T30](../delivery/test-plan.md#t30-responsive-accessibility) for browser checks.

## Footer and artwork

The email and phone links open the visitor’s mail and dialer apps. Facebook and LinkedIn use the supplied destinations. The [X logo](https://about.x.com/en/who-we-are/brand-toolkit) uses the [Font Awesome X icon](https://fontawesome.com/icons/x-twitter?f=brands&s=solid). The share link sends only the public site origin and the tagline to the post composer when opened. Newsletter controls are disabled until a delivery endpoint exists.

The [homepage photos](../../src/assets/home) are local WebP downloads under the [Unsplash License](https://unsplash.com/license). These photographs illustrate occasions, the catering process and the partner invitation. Package cards and detail pages use the caterer’s own cover when available, with a cloche icon for missing or failed images.

| Homepage file | Photographer and source |
| --- | --- |
| `banquet.webp` | [Takashi Miyazaki](https://unsplash.com/photos/LZDdhaYd9Z4) |
| `birthday.webp` | [Georg Krause](https://unsplash.com/photos/BkopNBlxkek) |
| `chef.webp` | [Alfonso Betancourt](https://unsplash.com/photos/u3OOrE2jeHg) |
| `corporate.webp` | [Filip Rankovic Grobgaard](https://unsplash.com/photos/CHXf0WF_cZk) |
| `family.webp` | [Aurela Redenica](https://unsplash.com/photos/8mS6EwfkUyc) |
| `feast.webp` | [LOLA AZIZADA](https://unsplash.com/photos/LxkWpGMEwlM) |
| `garden.webp` | [elisadventure photographe](https://unsplash.com/photos/K95eh-aLHBA) |
| `paneer.webp` | [Kalyani Akella](https://unsplash.com/photos/gml9g1kRQcM) |
| `reception.webp` | [Jonathan Borba](https://unsplash.com/photos/-3I06f5rdL4) |
| `service.webp` | [Peter Muniz](https://unsplash.com/photos/fRztG1Q96Sk) |
| `wedding.webp` | [Joshua Manjgo](https://unsplash.com/photos/5RfyQ9urdx0) |

About uses [wedding-table.webp](../../src/assets/wedding-table.webp), created with the built-in ImageGen tool and encoded as WebP.

<details>
<summary>Final image prompt</summary>

> Use case: photorealistic-natural. Asset type: one edge-to-edge square editorial food photograph for a Bangladeshi premium catering website, with no graphics and no text. A breathtaking lavish yet intimate real Bangladeshi wedding banquet tablescape, photographed in luminous warm late-afternoon light slightly from above at 40 degrees, as if a seated guest were looking at an irresistible welcoming meal. HERO foreground at center is a large, shallow, elegant, antique golden brass platter brimful of saffron rice polao, tender browned glossy spiced chicken roast pieces, caramelised onions, cashews, a few tiny fresh mint and cilantro leaves on top. Everything looks freshly cooked and remarkably delicious, with rich textures and sharply detailed distinct grains of rice. Beautiful background, upper third: inviting layers of elegant glass stemware, a low graceful arrangement of white and blush roses with green foliage, warm soft candle bokeh. Around the sides of the main platter, artfully cropped: small exquisite brass dishes of cucumber and tomato salad, a bit of creamy raita, copper bowl of red curry, soft forest green folded napkin at the lower right and a golden serving spoon on pale ivory linen. High-end food styling, very natural, generous but composed. Directional sunlight from upper left with delicate shadows, hints of luminous highlights on real glass and brass, warm white, amber, fresh emerald palette. Full-frame professional food photography, 50mm, shallow depth of field so the platter and food pop out and flowers softly blur. Keep the focus on the sumptuous main platter: large and clearly visible in the center and lower part. Square 1:1 composition with food in the center, suitable for a rounded upper crop. No illustration, no collage, no arch or border, no watermark, no typography, no lettering or signs, no people.

</details>

The sign-in pages use [garden-supper.webp](../../src/assets/garden-supper.webp), created with the built-in ImageGen tool and encoded as WebP.

<details>
<summary>Final authentication image prompt</summary>

> Use case: photorealistic-natural. Asset type: one borderless vertical 4:5 or 2:3 editorial photograph to fill the left panel on a luxurious event catering website. A sumptuous Bangladeshi alfresco wedding supper at blue hour in a lush dark emerald garden. In the lower middle foreground, the hero is a large shallow glowing antique brass platter heaped with saffron basmati rice and a deep golden red rich roast chicken garnished with caramelized onions, tiny herbs, cashews. A tastefully cropped dish of bright cucumber and red tomato salad and a small copper bowl aside. Side view from sitting at the long banquet table. Ornate stemware for water, gleaming brass candleholders with tall lit ivory taper candles, delicate cream and apricot roses and deep green foliage arrangements. Warm glowing festoon lights in the distance at the top of the frame in beautiful airy soft bokeh. Deep forest green linen tablecloth in the bottom quarter fills dark soft negative space at the foot of the frame under the main dish. Natural shadows, romantic atmosphere, candles illuminate the gleaming golden brass platter and the bright rich rice in crisp focus. Charming, elegant, tactile and genuinely appetizing, rich dark greens and lush warm amber. Real professional photography, intimate, 50mm, slightly elevated side angle, shallow depth of field, vibrant highlights and deep shadows. Intentional restrained elegant styling. No people, no hands, no overlays, no labels, no writing, no lettering, no typography, no menu or signage, no logo, no borders.

</details>
