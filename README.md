# Acacia Firenze

Luxury apartment rental website for Florence, Italy. Built with Astro, Tailwind CSS, and DatoCMS.

## 🏛️ Overview

Acacia Firenze showcases luxury apartments in the historic center of Florence, providing a seamless booking experience with multi-language support (Italian/English) and dynamic content management.

### Key Features
- 🌐 Multi-language support (IT/EN)
- 🏠 Dynamic apartment listings with advanced filtering
- 🗺️ District-based exploration of Florence
- 🎨 Mood-based thematic collections
- 📱 Fully responsive design
- 🖼️ Optimized responsive images with DatoCMS integration
- ⚡ Server-side rendering on Vercel
- 🔍 Fuzzy search functionality
- 🎯 SEO optimized with DatoCMS integration
- 📅 Integrated Beddy.io booking widget

## 🚀 Live Demo

- Preview: https://086ec123.acacia-firenze.pages.dev
- Production: https://acacia-firenze.vercel.app
- GitHub: https://github.com/spleenteo/acacia-firenze

## 🛠️ Tech Stack

- **Framework**: Astro 5.0 (SSR mode)
- **Styling**: Tailwind CSS 4.0 + DaisyUI
- **CMS**: DatoCMS (GraphQL API)
- **Images**: @datocms/astro for responsive image optimization
- **Icons**: Iconify (Iconoir set)
- **Deployment**: Vercel
- **Type Safety**: TypeScript + GraphQL Code Generator

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/spleenteo/acacia-firenze.git
cd acacia-firenze

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Add your DatoCMS API token to .env
```

## 🧞 Commands

| Command | Action |
|---------|--------|
| `npm run dev` | Start local dev server at `localhost:4321` |
| `npm run build` | Build production site to `./dist/` |
| `npm run preview` | Preview build locally |
| `npm run codegen` | Generate TypeScript types from GraphQL |
| `npm run codegen:watch` | Watch mode for GraphQL codegen |
| `npm run vercel:build` | Run Vercel’s build locally |
| `npm run deploy:vercel` | Deploy the current branch to Vercel production |

## 📁 Project Structure

```
.
├── src/
│   ├── components/        # Reusable Astro components
│   │   ├── ApartmentCard.astro
│   │   ├── DistrictCard.astro
│   │   ├── MoodCard.astro
│   │   ├── CardLabel.astro
│   │   ├── Gallery.astro
│   │   ├── ImageBlock/
│   │   ├── ImageGalleryBlock/
│   │   ├── ResponsiveImage/
│   │   ├── Navigation.astro
│   │   ├── Footer.astro
│   │   ├── BeddyWidget.astro
│   │   └── TranslationsProvider.astro
│   ├── layouts/          # Page layouts
│   ├── lib/
│   │   ├── datocms/     # DatoCMS integration & queries
│   │   ├── i18n/        # Internationalization with Rosetta
│   │   └── seo/         # SEO utilities
│   ├── pages/           # Route pages
│   │   └── [locale]/    # Dynamic locale routing
│   │       ├── index.astro
│   │       ├── accommodations/
│   │       ├── districts/
│   │       └── moods/
│   └── styles/          # Global styles
├── scripts/             # Build scripts
│   └── fetch-translations.mjs
└── docs/               # Documentation
    ├── CLAUDE.md       # Detailed project documentation
    └── DEPLOYMENT.md   # Deployment guide
```

## 🌍 Deployment

The production deployment runs on Vercel.

### Quick Deploy
```bash
# Login to Vercel
npx vercel login

# Create a preview deployment
npx vercel deploy

# Promote to production
npm run deploy:vercel
```

### Environment Variables in Vercel
Configure the following under **Project Settings → Environment Variables**:
1. `DATOCMS_API_TOKEN` – Read-only CDA token (also used locally for schema generation)
2. `DATOCMS_ENVIRONMENT` – DatoCMS environment name (optional, defaults to `start`)

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

## 🔧 Environment Variables

Required environment variables:
- `DATOCMS_API_TOKEN` - Read-only API token from DatoCMS
- `DATOCMS_ENVIRONMENT` - DatoCMS environment (default: main)

## 🔌 Third-Party Integrations

### Beddy.io Booking Widget
The site integrates with Beddy.io for real-time booking functionality:
- Displays on apartment detail pages and home page
- Configured via `beddyId` field in DatoCMS
- Automatically loads when `beddyId` is present
- Responsive and mobile-friendly

## 📝 Documentation

- [CLAUDE.md](./CLAUDE.md) - Detailed project documentation for AI assistants
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Comprehensive deployment guide

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is private and proprietary. All rights reserved.
