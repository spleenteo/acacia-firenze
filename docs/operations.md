# Operations & Deployment

## Hosting & Environments
- **Platform**: Vercel. The Astro project now uses `@astrojs/vercel/serverless`; deployments should be managed via the Vercel dashboard or CLI (`npm run deploy:vercel`).
- **Build Command**: `npm run build` (runs `translations:fetch` then `astro build`). Vercel’s default install command (`npm install`) suffices as long as `DATOCMS_API_TOKEN` is present.
- **Output**: Serverless functions plus static assets under `.vercel/output`. Do not check compiled `dist/` bundles into git.
- **Environment Variables**: Configure at minimum `DATOCMS_API_TOKEN` (read-only CDA or schema token) and optional `DATOCMS_ENVIRONMENT` in Vercel project settings. Client-side tokens such as `PUBLIC_DATOCMS_SITE_SEARCH_API_TOKEN` must remain segregated from server tokens.

## Local & CI Workflow
- `npm run dev` triggers `scripts/sync-datocms.mjs` before `astro dev`, regenerating `schema.ts` and refreshing `docs/DATOCMS.md` when a management token is available.
- `npm run build` should be the default CI step. Until `npm run codegen` succeeds again, type drift remains a risk; fixing the GraphQL documents restores that step.
- Add a GitHub Actions workflow to execute `npm ci`, `npm run sync-datocms`, `npm run codegen`, and `npm run build` to catch regressions before merging.

## Preview & Revalidation
- Draft/preview mode is not yet implemented. Plan to add `/api/preview`, QueryListener support, and signed cookies so editors can view unpublished content without exposing draft tokens.
- No ISR or webhook revalidation pipeline exists. Once preview is in place, configure DatoCMS webhooks to trigger `vercel deploy --prod --prebuilt` or Vercel’s revalidation API for relevant routes.

## Secrets Management
- Rotate the leaked management token in `.env`, remove local secret files from git history, and rely on Vercel-managed secrets for all deployments.
- Document required variables in `README.md` and ensure `.env.example` reflects the minimal local setup (published CDA token, optional environment name).

## Monitoring & Observability
- Front-end telemetry currently uses Google Analytics, Iubenda scripts, and Vercel Analytics. There is no server-side error reporting; consider Sentry or Logflare once SSR traffic grows.
- Debug routes (`src/pages/api/test-datocms.ts`, `src/pages/api/debug.ts`, `src/pages/test-env.astro`, `src/pages/env-check.astro`) should be removed or guarded to avoid leaking environment state in production.

## Backlog
- Secure the `/staff` routes before production (authentication or access removal).
- Implement caching strategy for frequent CDA queries (locales, navigation, home content) to reduce latency and rate-limit exposure.
- Ensure translations pipeline (`scripts/fetch-translations.mjs`) aligns with the actual DatoCMS model before relying on generated JSON files.
