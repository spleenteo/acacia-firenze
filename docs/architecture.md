**Overview**

- Astro 5.15 is configured for static output with `prerender = true` on pages; `src/layouts/BaseLayout.astro` wraps all routes and pulls global navigation + SEO using the DatoCMS CDA at build time (astro.config.mjs:1-18, src/layouts/BaseLayout.astro:1-124).
- Component structure follows the `_graphql.ts` + `index.astro` pattern mandated in AGENTS.md, with shared fragments under `src/lib/datocms/commonFragments.ts` and utility view-model mappers in `src/lib`.
- All content originates from DatoCMS via `executeQuery`, which uses the server-only `DATOCMS_PUBLISHED_CONTENT_CDA_TOKEN`; no local CMS data store is maintained (src/lib/datocms/executeQuery.ts:1-26).

**Data Flow**

- Each routed page issues GraphQL queries defined alongside it (e.g., `src/pages/libri/index/_graphql.ts`), mapping records to view models with helpers like `mapBooksToCards` before rendering components.
- The layout requests menu pages and favicon tags on every render; individual sections assemble structured text through `@datocms/astro/StructuredText` or via `toRichTextHtml` for legacy HTML strings.
- Client-side search bundles a small ES module via `scripts/build-search-client.mjs` and talks to DatoCMS Site Search using the public token exposed through `data-*` attributes (src/pages/cerca/index.astro:6-78, scripts/build-search-client.mjs:1-37).
- `src/pages/llms-full.txt.ts` è un endpoint prerender che replica le query del vecchio script e produce direttamente `dist/llms-full.txt` durante la build, con le query centralizzate in `src/pages/llms-full/_graphql.ts` (src/pages/llms-full.txt.ts, src/pages/llms-full/\_graphql.ts).

**Build & Deploy**

- `BookCarouselSection` importa `swiper/element/bundle` inline, quindi non serve più copiare asset in `public/vendor`; basta mantenere la dipendenza `swiper` aggiornata (src/components/BookCarouselSection/index.astro:1-134).
- Il layout principale non usa `ClientRouter` né animazioni `transition:*`; ogni pagina viene resa come HTML statico evitando hydration globale superflua (src/layouts/BaseLayout.astro:1-170).
- Lo schema GraphQL (`schema.ts`) e `docs/DATOCMS.md` vengono sincronizzati automaticamente all’avvio tramite `npm run sync-datocms`, che rigenera lo schema quando `DATOCMS_API_TOKEN` è presente (leggendo anche token legacy dal `.env`) e aggiorna la doc solo se il contenuto remoto varia (package.json:7-15, scripts/sync-datocms.mjs:1-110).
- `npm run prebuild` oggi ricostruisce solo il client di ricerca prima che `npm run build` esegua `astro check` e la build di produzione (package.json:10-18, scripts/build-search-client.mjs:1-37).
- Repository targets Vercel per README guidance; env vars (`DATOCMS_*`, `PUBLIC_DATOCMS_SITE_SEARCH_API_TOKEN`, `PUBLIC_SITE_URL`) are required at build/publish time and are defined in datocms.json for deployment tooling (README.md:49-80, datocms.json:1-31).
- A `wrangler.toml` is present for Cloudflare Pages static hosting, matching Astro’s static output directory, but no Cloudflare adapter is wired in the Astro config (wrangler.toml:1-3).

**Structure & Conventions**

- `src/components` contains reusable UI with TS view-model facades (`index.ts`) and CSS modules; DatoCMS structured text blocks live under `src/components/datocms/structuredText`.
- `src/pages/…/_graphql.ts` files import component fragments (`BOOK_CARD_FRAGMENT`, `BANNER_SECTION_FRAGMENT`, etc.) to reduce duplication when building queries.
- Shared logic for authors, books, suppliers, SEO, and structured text lives under `src/lib`, with TypeScript types mirroring the generated `schema.ts` file (src/lib/\*.ts, schema.ts).
- Global styles and Tailwind configuration establish the design system; Tailwind is integrated via `@astrojs/tailwind` with custom colors and zero-radius defaults (src/styles/global.css, tailwind.config.mjs).
# Architecture Overview

## Stack & Runtime
- **Framework**: Astro 5.10.2 configured for server output. Runtime integrations currently target the Cloudflare adapter (`astro.config.mjs`), even though project requirements call for Vercel. This mismatch should be reconciled (either adopt the Vercel adapter or update the deployment plan).
- **Styling**: Tailwind CSS 4 (via `@tailwindcss/vite`) with DaisyUI for components and a thin custom theme in `src/app.css`.
- **Rendering model**: Pages are server-rendered Astro components; no client islands are enabled except for third-party widgets (Beddy) and data attributes that trigger full-page reloads. View transitions are globally enabled in `layouts/Layout.astro`.
- **CMS**: DatoCMS provides all dynamic content over GraphQL. The project depends on generated types (`schema.ts`, `src/lib/datocms/types.ts`) and the `@datocms/astro` image helper for responsive assets.

## Routing & Page Composition
- `src/pages/index.astro` inspects the request (headers, cookies, URL) to redirect users to their preferred locale.
- `src/pages/[locale]/index.astro` is the primary home route. It fetches the home singleton and apartment promos from DatoCMS, renders hero/mood/promo sections, and optionally injects the Beddy booking widget.
- `src/pages/[locale]/[...slug].astro` is a placeholder for secondary marketing pages (experiences, blog, etc.). It does not yet fetch content; copy is static.
- Additional routes (`env-check.astro`, `test-env.astro`, `/api/debug`, etc.) exist solely for debugging and leak environment metadata. They should be removed or protected before production.

## Data Flow & Integrations
- `src/lib/datocms/index.ts` wraps `graphql-request` and reads `DATOCMS_API_TOKEN`/`DATOCMS_ENVIRONMENT` from `astro:env/server`. Every high-level fetch in `src/lib/datocms/api.ts` funnels through this helper.
- GraphQL queries live inline inside `api.ts` as `gql` strings; there is also a legacy `src/lib/datocms/queries/` directory with colocation fragments. Several of those documents reference models that no longer exist (`apartmentsPage`, `allTranslations`) which currently breaks `npm run codegen`.
- Locale discovery (`src/lib/datocms/locales.ts`) hits `_site.locales` and caches the result for 30 minutes in module scope. On Cloudflare/Vercel this cache is not guaranteed to persist between requests.
- Utility modules duplicate responsibility for client creation (`get-client.ts`, `cloudflare.ts`, `cloudflare-context.ts`, `server/datocms.ts`, `api-cloudflare.ts`). Most are unused, creating confusion around the “official” runtime integration point.
- Translations are loaded on demand via Rosetta (`TranslationsProvider.astro`) but the generated JSON catalogs are absent; `scripts/fetch-translations.mjs` is supposed to write them by querying DatoCMS but currently targets an unavailable `allTranslations` collection.

## Build, Scripts & Generated Assets
- `npm run dev` runs `npm run sync-datocms` before `astro dev`. The sync script loads `.env`, executes `npx datocms schema:generate schema.ts`, and refreshes `docs/DATOCMS.md` from datocms.com.
- `npm run build` only runs `translations:fetch` before `astro build`; schema generation does **not** run automatically in CI builds, so types can drift.
- `npm run preview` / `preview:cloudflare` rely on Astro’s preview server and Wrangler respectively. There is no Vercel-optimized build step despite that being the stated hosting target.
- The compiled `dist/` output (including `_worker.js` bundles) is tracked in git, adding noise to diffs and risking accidental deployment of stale artifacts.

## Environment Configuration
- Required secrets: `DATOCMS_API_TOKEN` (read-write in scripts, read-only in production) and optional `DATOCMS_ENVIRONMENT`. They are defined through Astro’s environment schema but also hard-coded in `.env` and `.dev.vars`.
- No middleware or runtime guard ensures these values exist at request time; multiple debug routes attempt to locate them by probing different objects (`Astro.locals`, `context.env`).

## Known Architectural Gaps
- Preview/draft flows (`/api/preview`, QueryListener) requested by project standards are absent. All pages run against the published environment.
- Secondary routes (`[...slug].astro`) do not yet resolve content; navigation assumes their existence.
- Multiple GraphQL helper implementations increase maintenance burden and make it unclear which path should be used for Cloudflare vs. server builds.
- Hosting configuration, documentation, and scripts conflict (Cloudflare adapter vs. Vercel expectations). Unifying on a single deployment target will simplify tooling, secrets management, and caching strategy.
