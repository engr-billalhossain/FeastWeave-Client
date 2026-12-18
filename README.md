# FeastWeave

FeastWeave connects event organizers with catering businesses. Customers compare menus and request service at a fixed price per guest. Managers confirm availability and record delivery. Administrators manage access, moderate the catalogue and investigate booking or payment issues.

**Project status** — Product and engineering design. This repository contains specifications, interface designs and a delivery plan. Application code, deployment configuration and automated product tests are still to come.

## How a booking works

1. **Choose a menu.** The customer checks the minimum guest count, included items and per-person price. FeastWeave Assistant can narrow the choices by budget and preferences.
2. **Request service.** The API saves a copy of the selected offer. At BDT 500 per person for 100 guests, the booking total stays at BDT 50,000 even if the price changes later.
3. **Track delivery.** The manager accepts or declines the request. After acceptance, the customer can follow preparation and service through completion.
4. **Pay after delivery.** Only the booking owner can pay the full balance. The API verifies settlement with SSLCOMMERZ before issuing a receipt. A failed attempt leaves the balance visible.

## Documentation

| Area | Start here | Related documents |
| --- | --- | --- |
| Product | [Product overview](docs/product/overview.md) | [Feature requirements](docs/product/requirements.md) · [Business rules](docs/product/business-rules.md) · [User stories](docs/product/user-stories.md) |
| Design | [Screens and routes](docs/design/screens.md) | [Design system](docs/design/design-system.md) |
| Engineering | [System architecture](docs/engineering/architecture.md) | [HTTP API](docs/engineering/api-contracts.md) · [MongoDB data model](docs/engineering/data-model.md) |
| Delivery | [Implementation plan](docs/delivery/implementation-plan.md) | [Test coverage](docs/delivery/test-coverage.md) · [Test plan](docs/delivery/test-plan.md) |

## Planned architecture

- **Web client** — Next.js App Router, TypeScript, Tailwind CSS and shadcn/ui. Public pages share a catalogue with the customer workspace. Each role has its own dashboard.
- **API and data** — Express, TypeScript and MongoDB. Better Auth handles sign-in. The API checks the current role and record ownership, calculates booking totals and verifies payments.
- **Integrations** — Google for sign-in, Cloudinary for images, SSLCOMMERZ for hosted checkout and Gemini for recommendations from the published catalogue.

## Working on a feature

Start with the [coverage map](docs/delivery/test-coverage.md) to find the behavior, user story and test cases for a change. Check the [business rules](docs/product/business-rules.md) before changing who may act, how a booking advances or when payment is available. Keep affected screens, API contracts and tests in sync.

The [implementation plan](docs/delivery/implementation-plan.md#open-decisions) lists decisions that still need product or operational input.
