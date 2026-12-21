# LINGUISTICS

**An intelligent personal fashion stylist web application powered by AI.**

LINGUISTICS is a luxury, editorial-quality web platform that helps users discover outfits, understand their personal style, and receive personalized fashion recommendations through conversational AI. Designed with high-end fashion sensibilities and modern web technology, it combines sophisticated UI/UX with intelligent styling assistance.

## Overview

This is a **Phase 1 implementation** featuring:

- **AI Stylist Chat Interface** — Conversational styling recommendations with intelligent prompt handling
- **Editorial Design System** — Luxury aesthetic with Playfair Display serif headlines and custom color palette (warm ivory, deep burgundy)
- **Reusable Component Library** — Fully typed React components (Button, Input, Badge, Loading, Card)
- **State Management** — Zustand for scalable conversation and styling state
- **Responsive Design** — Mobile-first approach optimized for all devices
- **Sophisticated Animations** — Framer Motion staggered reveals and microinteractions
- **Production Ready** — Full TypeScript, optimized build, zero warnings

## Tech Stack

- **React 18** — Modern UI library with hooks
- **TypeScript** — Full type safety
- **Tailwind CSS** — Design system with custom tokens
- **Zustand** — Lightweight state management
- **Framer Motion** — Smooth animations and interactions
- **Vite** — Lightning-fast build and dev server
- **React Router** — Page navigation

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
git clone https://github.com/uditsharma-ux/linguistics.git
cd linguistics
npm install
```

### Claude API key (AI styling)

The AI styling service (`src/lib/anthropic/`) reads `ANTHROPIC_API_KEY` from the environment.

```bash
cp .env.example .env
# then edit .env and set ANTHROPIC_API_KEY (get a key at https://console.anthropic.com)
```

- `.env` is gitignored — never commit it.
- Keep the variable name as-is: do **not** prefix it with `VITE_`, which would inline the key into the browser bundle.
- The client is meant to run server-side (API route / serverless function), not in the browser.
- Tests mock the API and need no key: `npm test tests/lib/anthropic/styling.test.ts`.

### Development

```bash
npm run dev
```

Starts the dev server at `http://localhost:5173/` with hot module reloading.

### Build

```bash
npm run build
```

Generates optimized production build in `dist/` folder.

### Preview

```bash
npm run preview
```

Preview production build locally before deployment.

## Features

### Homepage
- Editorial hero section with animated headline: "Style, intelligently defined"
- Clear call-to-action guiding users to the AI stylist
- Sophisticated motion design with staggered reveals

### AI Stylist
- Conversational interface for styling assistance
- Example prompts:
  - "Style me for a dinner date"
  - "Build an old-money aesthetic outfit"
  - "Find outfits that complement my wardrobe"
  - "Help me style this jacket"
- Real-time message rendering with animations
- Mock AI responses (ready for real API integration)

### Design System
- **Colors:** Warm ivory (#F7F6F2), deep burgundy (#58252D), text gray (#777777)
- **Typography:** Playfair Display (serif headlines), Inter (UI text)
- **Spacing:** Consistent token system (xs–2xl)
- **Components:** Button, Input, Badge, Loading, Card with built-in animations

## Project Structure

```
src/
├── components/
│   ├── common/           # Design system components
│   ├── features/         # Feature components (HeroSection, AIPromptComposer, ConversationalChat)
│   ├── layout/           # Layout components (Header)
│   └── pages/            # Page components (HomePage, StylistPage)
├── store/                # Zustand state management
├── services/             # AI service layer (mock responses)
├── config/               # Design tokens
├── styles/               # Global styles with Tailwind
└── App.tsx               # Main app with React Router
```

## Build Output

| Metric | Value |
|--------|-------|
| JavaScript | 336 kB (113 kB gzipped) |
| CSS | 8.92 kB |
| Errors | 0 |
| Warnings | 0 |

## Deployment

LINGUISTICS is ready to deploy to:
- **Vercel** (recommended) — Connect your repo for auto-deploys
- **Netlify** — Same process, drag-and-drop `dist/` folder
- **GitHub Pages** — Enable in repo settings

## Next Steps (Phase 2)

- Real authentication (login/signup)
- Actual AI API integration (OpenAI or similar)
- Digital wardrobe management
- Style profile creation and persistence
- Outfit collections and favorites
- Real image upload and processing

## Design Philosophy

LINGUISTICS prioritizes luxury and editorial sophistication:
- **No conventional SaaS aesthetics** — Custom design system
- **Generous whitespace** — Room to breathe
- **High-end fashion sensibilities** — Curated color palette and typography
- **Smooth interactions** — Every microinteraction purposeful
- **Accessible by default** — Semantic HTML, keyboard navigation, contrast ratios

## License

MIT

## Author

Udit Sharma — [uditsharma2526@gmail.com](mailto:uditsharma2526@gmail.com)

---

**Built with React, TypeScript, Tailwind CSS, and Framer Motion** ✨

## Quality checks

```bash
npm test               # unit/component tests (Vitest)
npm run build && npx vite preview --port 4173 &
npm run test:e2e       # Playwright E2E + screenshots (needs Chrome; CHROME_PATH to override)
npm run test:a11y      # axe-core scan, results in docs/axe-results.json
```

See `docs/FEATURES.md` (features, results, known limitations) and `docs/AI_ARCHITECTURE.md`.
