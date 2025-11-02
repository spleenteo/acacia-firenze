# Performance Notes

## Server Rendering & Data Fetching
- The home route (`src/pages/[locale]/index.astro`) performs two CDA round-trips (`getHomePage`, `getAllApartments`) per request. Consider memoising these results in a shared cache (Redis/Upstash) or introducing ISR via Vercel revalidation hooks once traffic increases.
- Locale discovery (`src/lib/datocms/locales.ts`) queries `_site.locales` on every cold start. The in-memory 30‑minute cache resets per Lambda; persisting locales in KV or embedding them at build time would cut repeated calls.
- `Navigation.astro` awaits `getSupportedLocales`, duplicating the fetch done by the middleware redirect. Passing locales through props or `context.locals` would remove one of the calls.
- Several legacy GraphQL documents (`src/lib/datocms/queries/navigation.graphql`, `translations.graphql`) still request data that is no longer rendered. Cleaning these up will reduce build-time overfetch and allow `npm run codegen` to succeed.

## Client Footprint
- Client JS is minimal, but `public/beddy-loader.js` loads the Beddy widget eagerly. Gate the script behind `IntersectionObserver` or hydrate only when `homePage.beddyId` is present on screen to save ~100 KB.
- Google Fonts are pulled via `<link rel="preconnect">`. Adding explicit `preload` tags or self-hosting would reduce layout shift on slower connections.
- Carousel pages import the full `swiper/element` bundle. Evaluate code-splitting or limiting usage to pages that need carousels.

## Build & Deployment
- `npm run build` executes `translations:fetch` before `astro build`, fetching up to 500 translation records irrespective of actual usage. Adjust the script once the translation model is confirmed to avoid unnecessary CDA load.
- `dist/` should remain untracked to keep diffs lean and prevent stale bundles from shadowing real regressions.
- Vercel automatically applies static asset caching. For dynamic routes consider setting `Cache-Control: s-maxage=<minutes>, stale-while-revalidate=<minutes>` via middleware once preview/draft support is implemented.

## Quick Wins
1. Cache locale/navigation data per deployment (e.g. in Vercel KV or at build time) to avoid duplicate CDA requests.
2. Remove unused GraphQL documents and rerun `npm run codegen` to restore typed operations.
3. Defer the Beddy widget until user interaction to minimise unused JS.
4. Benchmark large tables (staff catalogue) and consider moving them to authenticated dashboards outside the public build.
