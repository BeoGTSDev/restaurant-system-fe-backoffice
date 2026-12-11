# Kitchen web structure

This repository implements Kitchen/Dish Up, not a separate administrative dashboard.
`app/page.tsx` is a Next route entry point for `features/kitchen/KitchenPage.tsx`.
Feature components, DTO types, API transport and presentation/rules live in `features/kitchen/`.
Shared theme UI/providers live in `components/theme/`; the API base URL lives in `config/api.ts`.
Features do not import route modules. Existing login, polling, kitchen actions and styling are preserved.

Run `npm test`, `npm run lint`, and `npm run build` when dependencies are available.
Full rationale, actual checks and limitations: `../restaurant-system-backend/docs/workspace-architecture.md` (relative to this repository root).
