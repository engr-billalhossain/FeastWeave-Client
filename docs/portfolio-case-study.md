# FeastWeave: event catering marketplace

## Product

FeastWeave connects event organizers with catering businesses. Customers discover published menus and submit event requests. Managers maintain offerings, respond to requests and track service. Administrators moderate the catalogue and investigate issues.

## Engineering highlights

- Built a Next.js client and modular Express API backed by MongoDB.
- Enforced role authorization and resource ownership in the API, rather than relying on dashboard visibility.
- Stored immutable booking snapshots and calculated totals from server-side prices.
- Modeled booking stages as conditional transitions and verified payments through a server-owned ledger and gateway validation.
- Added recipient-scoped persistent notifications, one review per eligible completed and paid booking, and versioned personal and business profile updates.
- Validated uploaded images, stripped metadata, converted them to WebP and required owner/purpose matching when attaching them.
- Grounded AI recommendations in currently published catalogue data and server-computed eligibility.

## Verification completed locally

The client has passed its full Vitest suite, Playwright browser checks, ESLint, TypeScript checking, Prettier validation and production build in this workspace. The server has passed unit/HTTP tests, isolated MongoDB replica-set integration tests, ESLint, TypeScript checking, Prettier validation and production build. These checks use local fixtures and simulated provider responses; they are not evidence of a hosted deployment, live OAuth, production database readiness or a successful live payment.

The in-repository test coverage matrix and test plan are the available compliance references. `FeastWeave_Assignment_10.md` was not present in the accessible project folders during this audit, so a literal comparison with that external assignment remains outstanding.

## Operational limits and next checks

- Configure production domains and server-only secrets in Vercel/Render and separately apply database setup with appropriate privileges.
- Complete deployed HTTPS, exact-origin CORS, auth-cookie persistence and Google OAuth callback verification.
- Complete a provider sandbox checkout with reachable callbacks and verify IPN idempotency end to end.
- Extend the local Playwright suite to cover the full booking and manager transition journey. Complete provider-dependent payment verification with reachable sandbox callbacks.
- Complete manual screen-reader, keyboard-only and deployed responsive checks against the release build.

No deployment, live payment, provider credential, portfolio usage metric or business outcome is claimed here.
