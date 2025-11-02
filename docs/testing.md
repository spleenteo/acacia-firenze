**Current State**

- There is no automated test suite; the repo relies on `astro check`, build, and manual QA per AGENTS.md (package.json:14-21, AGENTS.md:45-60).
- No GitHub Actions or other CI workflows execute linting or builds, so regressions can land unnoticed (project lacks `.github/workflows`).
- `npm run test` ora lancia in sequenza `npm run format`, `npm run lint` (Prettier `--check` con `.prettierignore`) e `npm run build`; in questo modo il codice viene formattato automaticamente tranne per i file esclusi (es. `schema.ts`) e il bundle viene ricostruito in un unico comando (package.json:7-23, .prettierignore:1-6).

**Gaps**

- GraphQL queries are unvalidated at runtime; schema drift will only surface during builds, and preview mode cannot be smoke-tested without automation (src/lib/datocms/executeQuery.ts:13-26).
- Client search logic and CSV export scripts lack unit coverage, despite containing non-trivial parsing/formatting code (src/pages/cerca/search-page.client.ts:1-220, src/pages/staff/archivio-catalogo/index.astro:200-317).
- No accessibility or visual regression tests exist for high-traffic routes like `/` or `/libri`.

**Suggested Plan**

- Add a CI pipeline that runs `npm run lint`, `npm run build`, and (once added) component tests on pull requests.
- Introduce lightweight Vitest suites for pure utilities (authors/books formatting, structured text helpers) and Jest-like DOM tests for search CSV helpers where feasible.
- Incorporate GraphQL contract tests using generated types to assert required fields (e.g., map fragments through `executeQuery` with mocked responses) before deploying schema changes.
- Schedule manual checks for DatoCMS draft previews until automated preview coverage is implemented.
# Testing Status & Plan

## Current State
- No automated unit, integration, or end-to-end test suites are present. There are no Jest/Vitest/Cypress configs, and `package.json` lacks test commands.
- Manual scripts (`scripts/test-deployment.mjs`, API playground routes) are used for ad-hoc verification but cannot be run in CI and expose sensitive data.
- Type safety from `graphql-codegen` is broken due to invalid documents, so runtime GraphQL calls default to `any`.

## Gaps
- **Data contracts**: GraphQL schema changes can ship unnoticed because queries are unchecked. This is visible in the failing `npm run codegen` task.
- **Rendering**: Core components (Navigation, ApartmentCard, Home page) have no snapshot or accessibility coverage, so regressions in layout or translation wiring would only be caught manually.
- **Integration**: There is no smoke test to confirm that the build renders HTML without hitting live DatoCMS (useful for CI and preview deploys).

## Minimal Test Plan
1. **Restore `npm run codegen`** as a gating step. This provides static typing for all GraphQL operations and should run in CI.
2. **Add a Vitest suite** with:
   - Unit tests for utility modules (`src/lib/i18n`, `src/lib/datocms/locales`) using mocked fetch responses.
   - Snapshot tests for key Astro components via `@astrojs/test-utils` to ensure translations and responsive images render as expected.
3. **Introduce an integration smoke test** (Playwright or Lighthouse CI) that builds the site with mocked Dato responses and asserts that `/en/` returns status 200 and includes key sections.
4. **Security regression test**: add a check ensuring no routes expose environment data (fail CI if files named `*-env*` or `/api/debug` exist).

Establishing these lightweight tests will catch schema drift, ensure localisation logic works, and prevent debug utilities from shipping unnoticed.
