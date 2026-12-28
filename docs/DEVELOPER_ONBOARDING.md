# Developer Onboarding Guide

## Architecture Overview
CareerConnect separates UI, state synchronization, business logic, and persistence:

- `src/types/` — Shared entity contracts and filter/analytics shapes
- `src/constants/` — Categories (11), job types (6), statuses, poster specs, demo seeds
- `src/utils/` — Pure deterministic helpers (`crypto`, `format`, `id`, `match`, `pdf`, `validation`, `searchHistory`)
- `src/data/` — LocalStorage repository, IndexedDB blob store, cross-tab sync bus, and seed dataset
- `src/services/` — Modular business logic (`auth`, `job`, `application`, `notification`, `profile`, `poster`, `analytics`, `settings`, `audit`, `interview`, `offer`, `message`)
- `src/context/AppContext.tsx` — Reactive store provider wired to `window` `storage` events
- `src/pages/` — Lazy-loaded `public/`, `admin/`, and `seeker/` route modules
- `src/tests/` — 10 Vitest suites verifying pure utilities and end-to-end service workflows

## Common Commands
- `npm run dev` — Start Vite dev server (default port `5173`)
- `npm run typecheck` — Strict TypeScript check (`tsc -b --noEmit`)
- `npm test` — Execute all Vitest unit & workflow tests
- `npm run build` — Code-split production build to `dist/`
- `npm run preview` — Preview production bundle locally

## Data Reset
Sign in as Admin → **Settings** → **Reset Demo Data** (or clear browser LocalStorage + IndexedDB for the localhost origin).
