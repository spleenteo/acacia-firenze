# Deployment Guide (Vercel)

## 1. Prerequisites
- Vercel account with access to the target organisation/project.
- DatoCMS read-only CDA token (and optional management token for schema generation).
- `vercel` CLI (`npm install -g vercel` or use `npx vercel`).

## 2. Environment Variables
Configure these in **Vercel → Project Settings → Environment Variables** for Production, Preview, and Development:
| Name | Scope | Description |
| ---- | ----- | ----------- |
| `DATOCMS_API_TOKEN` | Server | Read-only CDA token used at build/runtime. Required for `npm run sync-datocms`. |
| `DATOCMS_ENVIRONMENT` | Server | Optional DatoCMS environment name (defaults to `start`). |
| `PUBLIC_DATOCMS_SITE_SEARCH_API_TOKEN` | Server/Client | Public Site Search token used in the search page. |
| `PUBLIC_SITE_URL` | Server/Client | Absolute site URL used for sitemaps and SEO tags. |

> Rotate any tokens previously committed to git before populating them in Vercel.

## 3. Build & Output Settings
- **Install Command**: `npm install`
- **Build Command**: `npm run build`
- **Output Directory**: Determined automatically by the Vercel adapter (`.vercel/output`); do not override.

`npm run build` runs `npm run translations:fetch` followed by `astro build`. Ensure the translation query succeeds or adjust it to the actual DatoCMS model.

## 4. Deploying from the CLI
```bash
# Authenticate once
npx vercel login

# Create a preview deployment
npx vercel deploy

# Promote the current branch to production
npm run deploy:vercel
```

Preview deployments inherit the same environment variables (Preview scope). Production deploys require Production scope variables to be set.

## 5. GitHub Integration
1. Connect the repository to Vercel and pick the desired branch (usually `main`).
2. Vercel will create preview deployments for every pull request.
3. Protect the `main` branch by requiring CI checks (e.g. `npm run build`, `npm run codegen`) before merging.

## 6. Post-Deploy Checklist
- Test `/[locale]/` pages for each configured locale.
- Verify analytics and third-party scripts load correctly.
- Remove or secure diagnostic routes (`/api/debug`, `/test-env`, etc.) before announcing the site.
- Plan revalidation/webhooks for DatoCMS publishes (future enhancement).
