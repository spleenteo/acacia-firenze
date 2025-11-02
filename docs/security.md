**Critical Findings**

- CWE-79 (Reflected/Stored XSS) — `toRichTextHtml` returns raw CMS HTML when the string “looks like” markup, and multiple components feed that directly into `set:html`; a malicious editor could inject `<script>` that executes for every visitor (src/lib/text.ts:65-95, src/pages/index.astro:345-355, src/components/SupplierCard/index.astro:71-139, src/pages/autori/[slug]/index.astro:138-158).
- CWE-200 (Information Exposure) — The “Area staff” pages are prerendered static routes with no authentication, exposing full catalog data including stock counts and internal metadata; `robots.txt` cannot prevent direct access (src/pages/staff/index.astro:1-55, src/pages/staff/archivio-catalogo/index.astro:1-317, public/robots.txt:1).

**High Priority**

- Preview security gap — There is no `/api/preview` route or draft-mode guard; all fetches use the published CDA token, so anyone with a draft token would need to alter code locally, and preview mode cannot be restricted or signed (src/lib/datocms/executeQuery.ts:13-26, AGENTS.md:83-89).
- Excessive CSV export — The staff CSV button generates downloadable files client-side with all catalog metadata; even if the page is later secured, ensure downloads respect auth and avoid exposing secrets such as unpublished pricing (src/pages/staff/archivio-catalogo/index.astro:200-317).

**Additional Observations**

- Third-party scripts (Google Analytics, Iubenda, Vercel analytics) are injected inline without integrity attributes; monitor their availability and consider deferring non-critical scripts to reduce the attack surface (src/layouts/BaseLayout.astro:132-210).
- `llms-full.txt` intentionally republishes large slices of content, including author bios and contact mailto links; confirm that this dataset is acceptable for open distribution and redact sensitive fields if needed (dist/llms-full.txt via src/pages/llms-full.txt.ts).
- Environment tokens are read via Astro’s env schema, but `.env.example` only documents the published CDA token; document the draft and CMA tokens separately to reduce misconfiguration risk (astro.config.mjs:6-16, .env.example:1-3).
- Verifica che `PUBLIC_DATOCMS_SITE_SEARCH_API_TOKEN` sia emesso tramite un ruolo DatoCMS limitato al permesso “Perform Site Search API calls”; token riutilizzati dalla CMA o da ruoli admin finiscono nel bundle client e concedono accesso in scrittura all’API (src/pages/cerca/index.astro:6-78, DatoCMS Site Search → API tokens).
# Security Review

## Critical (P1)
- **Leaked DATOCMS API token** — `.env:1` and `.dev.vars:5` contain an active management token that is committed to git. This credential must be revoked in DatoCMS, removed from history, and replaced with environment-specific secrets before the next deploy.
- **Unprotected diagnostic endpoints** — Several routes (`src/pages/api/test-datocms.ts`, `src/pages/api/debug.ts`, `src/pages/test-env.astro`, `src/pages/env-check.astro`, `functions/api/env-test.js`) are publicly reachable and enumerate runtime environment keys, token lengths, and schema data. They provide attackers with reconnaissance and should be deleted or gated behind authentication/feature flags.

## High (P2)
- **Verbose GraphQL error logging** — `datocmsRequest` logs the full query and variables on failure (`src/lib/datocms/index.ts:34-41`). If mutations or PII are ever sent, these logs could leak sensitive payloads. Sanitize errors before logging or downgrade to debug-only logging.
- **Credential discovery scripts** — Multiple helper modules (`src/lib/datocms/api-cloudflare.ts`, `cloudflare.ts`, `cloudflare-context.ts`, `src/lib/server/datocms.ts`) traverse `Astro.locals`, `context.env`, and `process.env`, logging where secrets were found. Consolidate into a single helper without console output to reduce the attack surface.
- **3rd-party widget injection** — `public/beddy-loader.js` loads external JS from `https://cdn.beddy.io` without Subresource Integrity or CSP controls. Ensure the domain is explicitly whitelisted in the eventual CSP and monitor for supply-chain changes.

## Medium / Observations
- **Preview/auth flows missing** — There is no `/api/preview` toggle or QueryListener, so editors cannot restrict draft access. Anyone who discovers unpublished slugs would see 404 placeholders, but future preview work must ensure draft tokens stay server-side.
- **No response-hardening headers** — Neither Astro nor Cloudflare configuration sets security headers (CSP, Permissions-Policy, HSTS). Add them via adapter config or a Vercel/Cloudflare edge middleware once the hosting target is confirmed.
- **Cookie scope** — `setLocaleCookie` marks the locale cookie as `httpOnly` and `sameSite=lax` (good), but leaving `secure` implicit means it may be sent over HTTP in local previews. When moving to production enforce `secure: true`.

## Recommended Next Steps
1. Rotate all DatoCMS tokens, scrub them from git history, and move secrets into environment managers (Vercel/KV/Cloudflare). Add `.env`/`.dev.vars` to `.gitignore` if not already.
2. Remove or guard the debug routes before shipping. Add automated tests or lint rules to prevent re-introduction of similar files.
3. Centralise GraphQL client creation without console noise, and add structured error logging that avoids dumping queries/variables.
4. Plan CSP/headers configuration once deployment platform is chosen; include `cdn.beddy.io`, `fonts.googleapis.com`, and Dato image domains as needed.
