**Runtime**

- `astro@^5.15.1` powers the static site; deployment relies on the default Vercel adapter with no extra runtimes bundled (package.json:20-24, astro.config.mjs:1-18).
- `@astrojs/tailwind`, `tailwindcss`, and `autoprefixer` deliver styling via Tailwind layers with custom brand tokens (tailwind.config.mjs:1-61).
- `swiper` serves the carousel web component; `BookCarouselSection` now imports `swiper/element/bundle` directly so no asset-copy step is required (src/components/BookCarouselSection/index.astro:1-134).

**CMS & Data**

- `@datocms/astro`, `@datocms/cda-client`, and `@datocms/cli` provide rendering helpers, GraphQL fetching, and schema generation; however, `@datocms/cma-client` is only re-exported for types and may be removable if unused elsewhere (package.json:20-36, src/types/datocms.d.ts:1-2).
- DatoCMS data flows mainly through `@datocms/cda-client`; the LLM export ora sfrutta un endpoint Astro (`src/pages/llms-full.txt.ts`) invece di uno script dedicato, quindi `dotenv-cli` resta necessario solo per strumenti occasionali come `npm run sync-datocms` (package.json:7-18, src/pages/llms-full.txt.ts).

**Monitoring & Analytics**

- `@vercel/analytics` and `@vercel/speed-insights` are embedded conditionally in production, complementing legacy Google Analytics and Iubenda snippets defined inline (package.json:24-30, src/layouts/BaseLayout.astro:132-210).

**Tooling**

- Formatting is handled by `prettier` + `prettier-plugin-astro`; no ESLint is configured, so lint coverage is limited to formatting (package.json:31-40).

**Risk Notes**

- Verify `swiper` updates promptly; pinned caret version can introduce breaking bundle changes, so consider locking to an exact version and bundling tree-shaken CSS.
- Verify `swiper` updates promptly; pinned caret version can introduce breaking bundle changes, so consider locking to an exact version and bundling tree-shaken CSS.
- Ensure `@datocms/cli` is updated when DatoCMS changes schema generation APIs; current version ^3.1.4 should be cross-checked against CLI release notes.
# Dependencies & Tooling

## Runtime Dependencies
- **astro@5.10.2** – Core framework providing SSR + static generation. Keep aligned with adapter choice (Cloudflare vs Vercel) when upgrading.
- **@datocms/astro@0.6.2** – Official image utilities for DatoCMS. Current minor is fine; watch for breaking changes when 1.x lands.
- **graphql-request@7.2.0** & **graphql@16.11.0** – Lightweight GraphQL client used across server helpers. No obvious CVEs, but consider moving to the official Dato client utilities (`listPagedIterator`, etc.) for pagination/typing.
- **@tailwindcss/vite@4.1.11** & **tailwindcss@4.1.11** – Tailwind v4 preview. The v4 series is still stabilizing; pin exact versions and plan regression testing when 4.2+ releases.
- **daisyui@5.0.43** – UI component layer. Frequently updated; pin to an exact version (no caret) to avoid surprise theme changes.
- **astro-icon@1.1.5** and **@iconify-json/iconoir@1.2.7** – Icon rendering pipeline. Safe but adds build-time fetch to icon sets.
- **js-cookie@3.0.5** – Currently unused in the shipping codebase (no imports). Evaluate removing to cut bundle size.
- **node-fetch@3.3.2** – Only referenced by CLI scripts. Node 18+ exposes global `fetch`, so this can likely be removed.
- **rosetta@1.1.0** – i18n store powering translations in `src/lib/i18n`.

## Dev & Build Tooling
- **@astrojs/cloudflare@^12.6.0** – Adapter for Cloudflare Pages/Workers. With the `^` specifier the project already resolved to 12.6.10 in `package-lock.json`; pinning an exact version would stabilise builds.
- **@datocms/cli@3.1.7** – Generates `schema.ts`. Keep in sync with Workspace API changes; the CLI requires Node 18+ and Dato management tokens.
- **graphql-codegen** plugins – Installed under runtime `dependencies/` instead of `devDependencies`. Moving them would improve install footprint for production deploys.
- **wrangler@4.23.0** – Only required for Cloudflare deployments. If the project standardises on Vercel, this can move to an optional script-specific dependency or be removed.

## Known Issues & Recommendations
- `npm run codegen` currently fails because of duplicate query names and references to non-existent models (`src/lib/datocms/queries/navigation.graphql`, `translations.graphql`). Fixing or deleting these documents is necessary to regain typed operations.
- Track `dist/` removal: bundling artifacts are committed alongside sources, complicating dependency audits and often hiding when a dependency bump changes the output.
- Consider introducing automated dependency health checks (e.g. Renovate) with guardrails that run `npm run build` and `npm run codegen` so schema changes or Tailwind upgrades do not silently break production.
- When preparing for Vercel, replace `@astrojs/cloudflare` with `@astrojs/vercel` (edge or node) and validate that no scripts depend on Wrangler-only behaviour.
