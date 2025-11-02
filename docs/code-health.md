# Code Health Assessment

## Current Strengths
- Astro pages are largely SSR-only with minimal client JavaScript, keeping complexity low.
- GraphQL access has been consolidated around `src/lib/datocms/index.ts` after removing legacy helpers.

## Issues to Address
- **Draft support is stubbed** — `executeQuery` still ignores draft mode and always uses the published token. This blocks preview tooling required by AGENTS.md.
- **Rich-text rendering** mixes StructuredText with manual `set:html`. Consolidate on safe renderers to avoid XSS and duplicated logic.
- **GraphQL documents are stale** — Files under `src/lib/datocms/queries/` reference missing models, causing `npm run codegen` to fail and forcing `any` usage in `src/lib/datocms/api.ts`.
- **Large static tables** (staff pages) live with public routes. They should move behind authentication or be removed to reduce maintenance burden.
- **No linting or tests** — The repo lacks ESLint/Prettier config (beyond default formatting) and automated tests, so regressions rely on manual review.
- **Build artefacts** — `dist/` is still tracked in git, obscuring meaningful diffs and risking stale deployments.

## Recommended Actions
1. Implement preview mode endpoints/components and update `executeQuery` to honour draft tokens.
2. Audit `src/lib/datocms/queries` and delete or fix outdated documents before re-enabling `npm run codegen`.
3. Replace ad-hoc HTML injection with StructuredText renderers or sanitized output helpers.
4. Introduce linting/test tooling (e.g. ESLint, Vitest) and wire them into CI alongside `astro check`.
5. Remove `dist/` and other generated outputs from version control.
6. Relocate debug/diagnostic pages (env checks, test endpoints) into a guarded area or remove them entirely.
