## Critical Findings

- **CWE-79 (Stored XSS)** — `toRichTextHtml` returns raw HTML strings that are piped into `set:html` in multiple components. Malicious editors could inject scripts that execute for every visitor. Sanitize the output or migrate to `StructuredText` rendering (src/lib/text.ts:65-95, src/pages/index.astro:345-355, src/components/SupplierCard/index.astro:71-139, src/pages/autori/[slug]/index.astro:138-158).
- **CWE-200 (Information Exposure)** — The staff catalogue pages are public and expose internal inventory data. These routes must be authenticated or removed before launch (src/pages/staff/index.astro:1-55, src/pages/staff/archivio-catalogo/index.astro:1-317, public/robots.txt:1).
- **Exposed DatoCMS token** — `.env` in the repo still stores an active management token. Rotate it immediately, purge from git history, and rely on Vercel project secrets going forward.

## High Priority

- **Preview security gap** — No `/api/preview` endpoint or QueryListener exists. All queries use the published CDA token, so draft content cannot be previewed securely (AGENTS.md:83-89, src/lib/datocms/api.ts).
- **Diagnostic routes leak env data** — `src/pages/api/test-datocms.ts`, `src/pages/api/debug.ts`, `src/pages/test-env.astro`, and `src/pages/env-check.astro` enumerate environment configuration and should be removed or shielded behind auth.
- **Verbose GraphQL error logging** — `datocmsRequest` logs entire queries/variables on failure (`src/lib/datocms/index.ts:34-41`). Replace with redacted logging to avoid leaking secrets in logs.
- **Third-party widget injection** — `public/beddy-loader.js` loads `https://cdn.beddy.io` without integrity checks. Ensure future CSP rules explicitly allow the domain and monitor for supply-chain updates.

## Additional Observations

- Inline analytics scripts (Google Analytics, Iubenda, Vercel Analytics) lack SRI hashes. Consider deferring non-essential scripts or consolidating them behind a consent manager.
- `llms-full.txt` republishes large portions of catalogue data. Confirm business approval for exposing these fields publicly and strip sensitive attributes if required (src/pages/llms-full.txt.ts).
- `.env.example` only documents the published CDA token; add guidance for preview/draft tokens so contributors do not accidentally reuse management credentials.
- Ensure `PUBLIC_DATOCMS_SITE_SEARCH_API_TOKEN` is generated from a restricted role limited to “Perform Site Search API calls” (src/pages/cerca/index.astro:6-78).
- `setLocaleCookie` should set `secure: true` in production to avoid transmission over HTTP.

## Recommended Next Steps
1. Rotate the leaked DatoCMS token, remove secrets from version control, and configure them exclusively via Vercel environment settings.
2. Delete or guard the diagnostic endpoints before production deployment.
3. Implement a draft/preview flow with secret gating and QueryListener support per project standards.
4. Sanitize or restructure rich-text rendering to prevent CMS-provided scripts from executing.
5. Add security headers/CSP (either via Astro middleware or Vercel config) covering fonts, Beddy widgets, and Dato image domains.
