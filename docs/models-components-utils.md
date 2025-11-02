# Models · Pages · Components · Utilities

## Pages
- `src/pages/index.astro` — Detects the visitor’s preferred locale (cookies, Accept-Language, URL) and redirects to `/{locale}/`. Calls `getSupportedLocales`, so it hits DatoCMS to read `_site.locales`.
- `src/pages/[locale]/index.astro` — Locale-specific home page. Fetches the home singleton (`getHomePage`) and up to six apartments (`getAllApartments`) from DatoCMS, renders hero/mood/promo sections, and optionally injects the Beddy widget.
- `src/pages/[locale]/[...slug].astro` — Placeholder for secondary marketing routes such as experiences, events, blog, etc. Currently renders static copy; no Dato queries yet.
- `src/pages/api/test-datocms.ts` — Diagnostic API that probes DatoCMS connectivity and returns environment metadata. Should be disabled outside of development.
- `src/pages/api/debug.ts` — Dumps environment-variable sources for runtime debugging. Remove or guard in production.
- `src/pages/env-check.astro` / `src/pages/test-env.astro` — SSR diagnostics that log or display where secrets are loaded from. Intended for troubleshooting only.
- `src/pages/beddy-test.astro` — Standalone page to verify the Beddy booking widget.

## Components & Blocks
- `src/layouts/Layout.astro` — Global shell establishing `<head>` metadata, translations provider, and ViewTransitions integration.
- `src/components/Navigation.astro` — Renders the main nav links and locale switcher. Fetches available locales from Dato at render time.
- `src/components/Footer.astro` — Simple footer shell (currently static content).
- `src/components/BeddyWidget.astro` — Injects the `<beddy-bar>` element plus loader script when a booking widget ID is provided.
- `src/components/ApartmentCard.astro` — Card UI for apartments with responsive images, pricing, and badges. Accepts optional promo overrides.
- `src/components/MoodCard.astro` / `HomeMoodCard.astro` — Mood list item styles for listing pages vs. the home page mosaic.
- `src/components/DistrictCard.astro` — Generic card for district content (not yet wired into a page).
- `src/components/Gallery.astro` — Responsive gallery grid/masonry using `@datocms/astro` images.
- `src/components/ResponsiveImage/*` — Wrapper around `@datocms/astro` `<Image>` plus colocation fragment to standardise responsive image usage.
- `src/components/ImageGalleryBlock/*` — DatoCMS block renderer with colocated fragment (`ImageGalleryBlockFragment`) and component using the generic responsive image component.
- `src/components/ImageBlock/*` — Simplified block renderer for a single image record.
- `src/components/CardLabel.astro` — Small badge overlay used by cards.
- `src/components/TranslationsProvider.astro` — Loads Rosetta translations JSON for the active locale at render time.

## Utilities & Libraries
- `src/lib/datocms/index.ts` — Primary GraphQL client wrapper using `astro:env/server` secrets. Exposes `datocmsRequest` and pagination helper `datocmsCollection`.
- `src/lib/datocms/api.ts` — High-level data access layer (home page, apartments, districts, moods, redirects). Queries are embedded as `gql` strings.
- `src/lib/datocms/locales.ts` — Fetches and caches `_site.locales` for 30 minutes.
- `src/lib/datocms/redirects.ts` — Retrieves redirect rules from the `Redirects` collection and adapts them to the internal `RedirectRule` type.
- `src/lib/datocms/graphql.ts` — Thin helpers for fragment colocation with `graphql-request` (`graphql` tag, `readFragment`).
- `src/lib/datocms/types.ts` — Generated GraphQL types and typed documents (currently stale because `npm run codegen` fails).
- `src/lib/datocms/queries/*.graphql` — Legacy colocated documents for apartments, home, moods, navigation, services, etc. Many reference outdated models and need curation.
- `src/lib/i18n/index.ts` — Rosetta-based locale utilities (cookie handling, translation loader, URL localisation helper).
- `src/lib/seo/index.ts` — Helpers to assemble meta tags, alternate links, and robots.txt content.
- `src/lib/server/datocms.ts`, `src/lib/datocms/api-wrapper.ts`, `api-cloudflare.ts`, `cloudflare.ts`, `cloudflare-context.ts`, `get-client.ts` — Alternate GraphQL client helpers used during Cloudflare experiments. Most are currently unused and candidates for removal once a single abstraction is finalised.

## Scripts & Tooling
- `scripts/sync-datocms.mjs` — Loads `.env`, runs `npx datocms schema:generate schema.ts`, and refreshes `docs/DATOCMS.md` from the public docs.
- `scripts/fetch-translations.mjs` — Queries `allTranslations` and writes locale JSON files for Rosetta (requires the corresponding Dato model).
- `scripts/explore-*`, `scripts/datocms/*` — Assorted exploratory utilities for inspecting the schema or migrating services. Many assume models that no longer exist.
- `scripts/test-datocms.mjs`, `scripts/test-deployment.mjs` — Manual diagnostics for verifying API access and deployed output. Do not run in production workflows.
