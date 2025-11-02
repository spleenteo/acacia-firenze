# Architecture Overview

## Stack & Runtime
- **Framework**: Astro 5.10.2 targeting server output. The project now uses the **@astrojs/vercel/serverless** adapter, producing Node-based Lambdas for Vercel deployments.
- **Styling**: Tailwind CSS 4 (via `@tailwindcss/vite`) with DaisyUI and site-specific tokens defined in `src/app.css`.
- **Rendering Model**: Pages render on the server with no client-side islands except for the optional Beddy widget script. `layouts/Layout.astro` enables ViewTransitions globally for smooth navigation.
- **CMS**: DatoCMS supplies content over GraphQL. Schema types are regenerated with `npm run sync-datocms`, which writes `schema.ts` and refreshes `docs/DATOCMS.md`.

## Routing & Page Composition
- `src/pages/index.astro` redirects users to their preferred locale by consulting cookies, Accept-Language headers, and URL segments.
- `src/pages/[locale]/index.astro` fetches the home singleton plus apartment promos (`getHomePage`, `getAllApartments`) and renders hero, mood, promo, and CTA sections. When a `beddyId` is present it embeds the booking widget.
- `src/pages/[locale]/[...slug].astro` is a placeholder for future marketing pages and currently renders static copy.
- Middleware (`src/middleware.ts`) handles redirect logic (root path, missing locales) and injects locale information into `context.locals` for downstream components.

## Data Flow & Helpers
- `src/lib/datocms/index.ts` is the single GraphQL client wrapper, reading `DATOCMS_API_TOKEN` and `DATOCMS_ENVIRONMENT` from `astro:env/server`. All higher-level fetches in `src/lib/datocms/api.ts` delegate to this helper.
- Additional GraphQL documents live in `src/lib/datocms/queries/`, but several reference deprecated models (`navigation.graphql`, `translations.graphql`). These must be curated before `npm run codegen` can succeed.
- Locale discovery (`src/lib/datocms/locales.ts`) queries `_site.locales` and caches the result in memory for 30 minutes. On Vercel the cache is per-Lambda cold start.
- Rosetta-based translations are loaded via `TranslationsProvider.astro`. The supporting `scripts/fetch-translations.mjs` expects an `allTranslations` model that is not yet present in DatoCMS.

## Build & Deploy Pipeline
- `npm run sync-datocms` executes `npx datocms schema:generate schema.ts` and refreshes the local docs before dev or build.
- `npm run build` performs `translations:fetch` followed by `astro build`, generating the Vercel serverless output.
- New scripts:
  - `npm run vercel:build` runs `vercel build` locally.
  - `npm run deploy:vercel` promotes the current branch via `vercel deploy --prod`.
- Legacy worker configuration (`wrangler.toml`, `/functions`) has been removed; deployments should now use the Vercel dashboard or CLI.

## Environment & Secrets
- Required secrets: `DATOCMS_API_TOKEN` and optional `DATOCMS_ENVIRONMENT` (default `start`). Configure them in Vercel Project Settings for all environments.
- Local development still reads `.env`, but secrets should not be committed; rotate the leaked tokens and rely on Vercel-managed values moving forward.

## Known Gaps
- Draft/preview flows (`/api/preview`, QueryListener) are not implemented despite being required by project standards.
- Several debug routes remain (`src/pages/api/test-datocms.ts`, `src/pages/test-env.astro`, etc.) and should be removed or gated before launch.
- `npm run codegen` fails because of stale GraphQL documents; resolving those issues will restore typed operations.
- Translation JSON files referenced by Rosetta are missing until `scripts/fetch-translations.mjs` is aligned with the actual DatoCMS model.
