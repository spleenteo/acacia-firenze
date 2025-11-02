**Key Issues**

- `executeQuery` advertises draft support but hardcodes `includeDrafts: false`, so preview features silently fail; update it to respect options and swap tokens as needed (src/lib/datocms/executeQuery.ts:13-26).
- Rich-text handling mixes StructuredText rendering with manual HTML injection; consolidate around structured renderers to maintain consistent escaping rules (src/pages/index.astro:345-355, src/components/SupplierCard/index.astro:71-139).

**Duplication & Dead Code**

- Hard-coded `first: 500` limits appear across numerous queries; centralise pagination helpers or shared query fragments to avoid scattering magic numbers (src/pages/libri/[slug]/\_graphql.ts:44-109, src/pages/autori/index/\_graphql.ts:11-37, src/pages/sitemap.xml/\_graphql.ts:4-24).

**Maintainability Gaps**

- No QueryListener/DraftMode toggler exists despite the requirement in AGENTS.md; introduce dedicated components/utilities to standardise preview flows (AGENTS.md:73-89).
- Staff tooling lives under `/src/pages/staff` alongside public content; once secured, consider relocating to an authenticated API route or a protected admin bundle to prevent accidental exposure (src/pages/staff/index.astro:1-55).
# Code Health Assessment

## Duplication & Structure
- Multiple GraphQL client wrappers exist (`src/lib/datocms/index.ts`, `api-wrapper.ts`, `api-cloudflare.ts`, `cloudflare.ts`, `cloudflare-context.ts`, `src/lib/server/datocms.ts`), each attempting to resolve environment variables differently. Most are unused, making it unclear which helper is authoritative. Consolidate into a single module and delete the rest.
- Queries are scattered between inline `gql` strings inside `src/lib/datocms/api.ts` and the legacy `src/lib/datocms/queries/*.graphql` files. The two sources have drifted, and the stale documents still ship with the repo.
- Page stubs such as `src/pages/[locale]/[...slug].astro` and debug utilities live alongside production routes without clear separation (e.g. `__playground/` or feature flag). This increases the risk of deploying experimental code.

## Dead / Unused Code
- `src/lib/datocms/api-wrapper.ts`, `api-cloudflare.ts`, `cloudflare.ts`, `cloudflare-context.ts`, and `src/lib/server/datocms.ts` are not referenced anywhere in `src/`. They can be removed once a definitive runtime helper is chosen.
- `scripts/*` contains numerous exploration scripts (`explore-homepage-original.mjs`, `debug-list-services.mjs`, etc.) that target models removed from the schema. Archive them or move into a `tools/legacy` folder to avoid confusion.
- `js-cookie` is declared but unused in the runtime; consider pruning.

## Build & Tooling Gaps
- `npm run codegen` fails because of duplicate operation names and invalid fields (`src/lib/datocms/queries/navigation.graphql`, `translations.graphql`). As a result, type safety is compromised and developers rely on `any` in `src/lib/datocms/api.ts`.
- No ESLint, Prettier, or formatting configuration is checked in, so code style depends on individual editors. Introducing linting would catch dead exports and inconsistent Tailwind usage earlier.
- Tests are absent. Even lightweight smoke tests for data fetching or component rendering would improve confidence during refactors.
- The compiled `dist/` directory is version-controlled, obscuring meaningful diffs and making it harder to enforce “builds must be reproducible from source”.

## Recommended Refactors
1. Pick a single GraphQL client abstraction, expose preview/draft toggles there, and delete redundant wrappers.
2. Curate the `src/lib/datocms/queries/` directory so only active fragments remain, then restore `graphql-codegen` to keep runtime types aligned with the schema.
3. Move playground/debug pages into a dedicated ignored directory or behind feature flags so production routes stay focused on user-facing content.
4. Add repository automation (lint/typecheck/codegen) to CI before allowing merges, reducing regression risk as the Dato schema evolves.
