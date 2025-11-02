**Hot Paths**

- The staff catalogue table renders hundreds of rows at build time and ships them as HTML plus client-side CSV logic, inflating static payloads and impacting perceived performance for what should be an internal-only tool (src/pages/staff/archivio-catalogo/index.astro:1-317).

**Client Bundles**

- `BookCarouselSection` imports `swiper/css/bundle` and the full `swiper/element` bundle; consider lazy-loading the component or trimming the bundle if carousel usage stays limited (src/components/BookCarouselSection/index.astro:1-134).
- Global scripts include legacy Google Analytics, Iubenda, and Vercel analytics; defer or async-load non-essential scripts to avoid blocking the main thread (src/layouts/BaseLayout.astro:132-210).

**Data Fetching & HTML Size**

- Many GraphQL queries request `first: 500` records (books, authors, sitemap, staff), producing large responses and risking truncation when the catalogue grows beyond 500 items; pagination or incremental builds would shrink payloads (src/pages/libri/index/\_graphql.ts:15-22, src/pages/sitemap.xml/\_graphql.ts:4-24, src/pages/staff/archivio-catalogo/\_graphql.ts:1-25).
- Base layout refetches navigation data for every page render; caching the `_site` query or lifting it into a single build hook would reduce repeated CDA calls (src/layouts/BaseLayout.astro:20-70).

**Build Costs**

- L’esportazione LLM ora avviene nel prerender dell’endpoint `src/pages/llms-full.txt.ts`, evitando round-trip aggiuntivi durante `npm run prebuild`; resta comunque un processo pesante per il CDA, quindi monitora i tempi di build quando il catalogo cresce (src/pages/llms-full.txt.ts, src/pages/llms-full/\_graphql.ts).
# Performance Notes

## Server-Side Rendering & Data Fetching
- The home route (`src/pages/[locale]/index.astro`) issues two GraphQL requests on every render: `getHomePage` and `getAllApartments`. There is no cache layer or ISR strategy, so the edge/platform must forward each request to DatoCMS.
- Locale detection (`getSupportedLocales` in `src/lib/datocms/locales.ts`) calls `_site.locales` during every cold start. The 30‑minute in-memory cache only helps on long-lived Node/V8 instances; on Cloudflare or Vercel edge functions this likely misses on each invocation.
- Navigation rendering (`src/components/Navigation.astro`) awaits `getSupportedLocales`, duplicating the fetch already performed for the redirect logic. Consider passing locales via props or wiring a cache with KV storage.
- Legacy GraphQL documents under `src/lib/datocms/queries/` fetch large responsive image payloads for models that are no longer rendered. Removing unused queries will shorten future builds and reduce the risk of accidental overfetching.

## Client-Side Footprint
- The public bundle is mostly static HTML/CSS. The only persistent client JavaScript is `public/beddy-loader.js`, which loads `beddybar.js` eagerly. Defer or conditionally load the widget only on routes that need booking to shave ~100 KB from the initial page.
- Fonts are pulled from Google Fonts without preloading. Consider self-hosting or adding appropriate `preload` links to minimise layout shifts.

## Build & Deploy Path
- `npm run build` runs `translations:fetch` (GraphQL round-trip for all translations) before invoking `astro build`. The script requests 500 records regardless of actual usage and writes JSON translations that are not checked in; ensure this is necessary for production builds.
- `dist/` is checked into git, which slows CI diffs and makes it harder to detect when a change causes a rerender. Remove it from version control to keep builds lean.
- No cache headers are set for rendered HTML or assets. When targeting Vercel, configure `Cache-Control` via middleware or `astro.config` to allow CDN edge caching of static segments (moods grid, translations, etc.).

## Quick Wins
1. Memoize locale and navigation data at build time (e.g. in `getStaticPaths`) and pass it through props to avoid duplicate GraphQL calls during SSR.
2. Remove unused GraphQL documents and dead data helpers; re-run `npm run codegen` to ensure only the required fields are fetched.
3. Lazy-load or gate the Beddy widget so it is only injected when `homePage.beddyId` exists and the widget becomes visible.
4. Configure CDN caching strategy once the production platform is confirmed (stale-while-revalidate for Dato-driven pages, immutable caching for assets and third-party fonts).
