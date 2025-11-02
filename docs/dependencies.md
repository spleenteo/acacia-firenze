# Dependencies & Tooling

## Runtime Packages
- **astro@5.10.2** — Core framework running in server mode on Vercel’s serverless runtime.
- **@astrojs/vercel@^9.0.0** — Adapter producing Node-based Lambdas for Vercel deployments.
- **@datocms/astro@0.6.2** — Official responsive image helpers used across card and gallery components.
- **graphql-request@7.2.0** / **graphql@16.11.0** — Lightweight GraphQL client used by `datocmsRequest` for CDA calls. Consider migrating to official Dato utilities (e.g. `listPagedIterator`) for pagination.
- **@tailwindcss/vite@4.1.11**, **tailwindcss@4.1.11**, **daisyui@5.0.43** — Tailwind v4 preview stack plus DaisyUI for component primitives. Pinning exact versions (no caret) is recommended because v4 is still stabilising.
- **astro-icon@1.1.5** & **@iconify-json/iconoir@1.2.7** — Icon rendering support. Adds build-time fetching of icon sets; keep versions aligned.
- **rosetta@1.1.0** — Client-side i18n store backing translation helpers.
- **js-cookie@3.0.5** — Currently unused in the runtime; safe to remove unless reinstated for client locale persistence.
- **node-fetch@3.3.2** — Only required by legacy scripts. Node 18+ provides a global `fetch`, so this dependency could be dropped.

## Dev / Build Dependencies
- **@datocms/cli@3.1.7** — Generates `schema.ts`. Requires a management token; update in lockstep with Dato CLI releases.
- **@graphql-codegen/*** plugins — Provide typed documents in `src/lib/datocms/types.ts`. `npm run codegen` currently fails due to stale queries; resolving those issues restores type safety.
- **vercel CLI** — Consumed through `npm run vercel:build` / `npm run deploy:vercel`. Ensure the project pins a compatible major version in CI environments.

## Risks & Housekeeping
- Confirm no legacy adapter packages remain in the lockfile after switching to `@astrojs/vercel`.
- Commit-free build artefacts: ensure `dist/` remains untracked to keep dependency diffs clean.
- Enable automated dependency updates (Renovate/Dependabot) coupled with CI steps (`npm run build`, `npm run codegen`) to catch regressions when Astro, Tailwind, or Dato packages upgrade.
