# Production deployment preparation

The client and API can be deployed separately. These manifests contain no credentials and do not create or alter a database. A deployment is not production-ready until the provider values below are configured and the manual verification checklist succeeds.

## Vercel client

Import the client repository in Vercel and use the repository root as the project root. [vercel.json](../../vercel.json) selects the Next.js framework; the standard Next.js build and output are used.

Set these project environment variables for Preview and Production using the correct API host for each environment:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://<api-host>/api/v1` |
| `API_INTERNAL_ORIGIN` | `https://<api-host>` |
| `SITE_ORIGIN` | Canonical public HTTPS client origin. Set explicitly for a custom domain. The fallback is the Vercel production hostname or localhost. |

`NEXT_PUBLIC_API_URL` is intentionally public and must contain no credential. `API_INTERNAL_ORIGIN` is a server-side rewrite destination, not an auth secret. Do not copy `BETTER_AUTH_SECRET`, MongoDB credentials, Gemini, Google OAuth, ImgBB, Resend or SSLCOMMERZ keys into the client project.

## Render API

Create a Render Blueprint from the server repository and review the [server render.yaml](https://github.com/engr-billalhossain/FeastWeave-Server/blob/main/render.yaml). The service builds the compiled API, runs the database readiness probe and does not automatically run database DDL during deploy. Render supplies `PORT`.

Configure these values in the Render service:

| Variable | Requirement |
| --- | --- |
| `CLIENT_ORIGIN` | Exact public Vercel origin, with HTTPS and no path or trailing slash. |
| `BETTER_AUTH_URL` | Same public client origin when the client proxies `/api/auth/*`. |
| `BETTER_AUTH_SECRET` | Stable, high-entropy secret of at least 32 characters. Keep it only in Render. |
| `MONGODB_URI`, `MONGODB_DB` | Production MongoDB replica-set or sharded deployment and a non-reserved database name. |
| `GEMINI_API_KEY` | Required by production environment validation. Keep server-side. |
| `API_PUBLIC_ORIGIN` | Public HTTPS API origin when enabling SSLCOMMERZ. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional pair for Google login. |
| `IMGBB_API_KEY` | Optional; enables media upload. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional pair; enables password recovery, address verification and dual approval for email changes. |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD` | Optional pair; omit both to keep checkout unavailable. Sandbox is the default. |

Set provider pairs together. Use a separate production database and credentials from development or sandbox. Never expose server variables through a `NEXT_PUBLIC_*` name.

## First administrator

After database setup and application startup, register a dedicated customer identity and verify it using Resend or a verified Google identity. Confirm the intended person and Better Auth user ID with the operator. In the server repository, set `BOOTSTRAP_ADMIN_USER_ID` only for the operator invocation of `npm run db:admin`. Clear the variable and sign in again. A profile ID cannot substitute for a Better Auth identity. Enrollment is audited and requires an active, verified account without open commitments and no existing real administrator. Use the dashboard for later role changes. Approve the business separately after promoting a manager.

## Database and callbacks

Before deploying the API version, run `npm ci`, `npm run build`, then `npm run db:setup` from the server repository against the intended database with an account allowed to create collections, validators and indexes. This is a separate, deliberate operation: the API verifies schema and indexes at startup but does not apply DDL. Keep a database backup and a rollback plan before setup.

Register the Google OAuth redirect as `https://<client-host>/api/auth/callback/google`. Configure the server's `CLIENT_ORIGIN` and `BETTER_AUTH_URL` to that exact client origin. Configure the payment provider IPN as `https://<api-host>/api/v1/payments/sslcommerz/ipn`; browser success, failure and cancellation callbacks are generated from the configured HTTPS `API_PUBLIC_ORIGIN`. Do not enable live checkout until the provider account, allowed origins and callback verification have been manually tested.

Render's readiness route is `/api/v1/ready`; it checks connectivity after the server has validated the configured database schema and indexes. CORS allows only the configured `CLIENT_ORIGIN` and credentials. Do not use wildcard origins or disable credential checks.

## Release checks and rollback

1. Run the client lint, type-check, tests and production build; run server lint, type-check, unit tests, isolated MongoDB integration tests and production build.
2. Deploy a Preview/staging client and API first. Confirm HTTPS, cookie persistence through the Next.js auth rewrite, exact-origin CORS, OAuth callback, manager/customer ownership, media attachment and database readiness.
3. Use only provider sandbox accounts to verify checkout, independent payment validation, callback replay behavior and verified-only notifications. No browser return alone proves payment.
4. Record deployed commit IDs, runtime versions, migration/index evidence and redacted sandbox references. Do not record secrets or customer data.
5. To roll back, stop the promotion, redeploy the last known-good client and API commits, and restore the database backup only if a verified schema/data rollback procedure exists. Do not delete indexes or reverse data transformations ad hoc.

### External verification still required

Production domains, provider credentials, database privileges, live CORS/OAuth behavior, hosted callback reachability and real sandbox transactions are environment-specific. The repository has not been deployed by this configuration, and this document does not claim that any provider or production check has succeeded.

## Operations and rollback

Use a staging replica set to rehearse the updated validators, saved-package collection, appointment and account indexes, first-admin command and a restore before public rollout. Check the provider settings and API host again when promoting a client build. Public environment values are embedded at build time. Confirm transaction limits and the actual merchant callback allowlist with sandbox evidence. Use separate databases for each merchant environment.

Monitor readiness, request IDs, error rates, provider timeouts and unresolved attempt age. Redact authorization, cookies, uploaded files, customer data and verification URLs at proxy and logging layers. Use shared throttling at the edge for multi-instance deployments. If rollout fails, pause new checkouts, preserve the transaction ledger and reconcile outstanding attempts before reopening. Restore the previous compatible builds together. Use a reviewed migration or a tested restore only after accounting for intervening writes. Never seed or reset a production database.
