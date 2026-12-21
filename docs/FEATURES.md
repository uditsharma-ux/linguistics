# Features, QA results and known limitations

> **Historical document.** Written for an earlier iteration of the project (before the Style DNA studio). It is kept for its QA history and no longer describes the current app. See `README.md` and `docs/STUDIO.md` for current behaviour.

Verified 2026-12-21 against the production build (`npm run build && vite preview`), Chrome 158 headless.

## Implemented features

**Homepage (`/`)** — cinematic hero with parallax/tilt (disabled under `prefers-reduced-motion`), three value
propositions (lazy-loaded illustrations), footer CTA, "Enter Studio" navigation, one `<h1>`.

**Atelier workspace (`/atelier`)**
- Desktop (≥769px): 40/60 split — conversation | canvas. Mobile (≤768px): WAI-ARIA tabs "Stylist / Look Canvas"
  (arrow/Home/End keys); active tab persisted across reloads.
- Conversation: threaded messages, context highlight chips, typing indicator, error banner with Retry,
  composer (500-char limit, counter, Ctrl/Cmd+Enter), mood-board and style-quiz buttons.
- AI recommendations: message → style context → outfit; photo → garment/colour analysis → outfit.
  Context accumulates across messages. See `AI_ARCHITECTURE.md`.
- Look canvas: editorial outfit result (garment cards, rationale, alternatives, "Keep it").
- Wardrobe grid: saved looks newest-first, select/load, delete with confirmation dialog (Esc cancels, focus
  trapped), lazy thumbnails with skeletons; looks, messages and active tab persist in `localStorage`.
- Image upload: click, keyboard (Enter/Space) or drag-and-drop; JPG/PNG/WebP < 5 MB; progress, preview, remove.

**Platform** — React Router with scroll reset and 404; Zustand stores; design tokens (11px minimum type,
burgundy/ivory/charcoal); server-side Claude proxy (`api/styling/[action].ts`, dev middleware in `vite.config.ts`);
`vercel.json` (SPA rewrite, 60 s function duration); `robots.txt`; meta description.

## Test results

| Check | Result |
|---|---|
| `npm run build` (tsc -b + vite) | passes; JS **425.9 KB** raw / 140.8 KB gzip, CSS 33.8 KB (budget 500 KB) |
| `npm test` (Vitest) | **180 / 180** passing, 9 files (the earlier 288/288 claim did not reproduce: the baseline had 30 failures, since removed with the legacy UI they covered) |
| `npm run test:e2e` (Playwright) | **24 / 24** passing — see list below |
| `npm run test:a11y` (axe-core, tags A/AA/AAA/2.2/best-practice) | **0 violations** on 8 page/state/viewport combinations |
| Lighthouse (mobile / desktop) | see table below |
| `npm run lint` | 0 errors; 6 pre-existing `react/only-export-components` / `set-state-in-effect` warnings |

E2E coverage: homepage hero → CTA → atelier → back; 404; mobile tabs (click, arrows, Home/End, persistence);
desktop split; composer send; AI message→outfit, 429→Retry→recovery, backend-down message, image→outfit
(single analysis call); image upload valid/invalid/remove; empty and seeded canvas; wardrobe load/cancel/delete/
persistence across reload; keyboard Tab order and Enter/Space on the upload zone; no horizontal overflow at
320/375/768/769/1024/1440/1920px with the correct layout switch at 768/769; CLS < 0.1; below-the-fold images lazy.

### Lighthouse (production build, headless Chrome 158, default simulated throttling)

| Page | Form | Perf | A11y | Best-practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 95–98 | 100 | 100 | 100 | 2.3–2.6 s | 0.014 | 30–50 ms |
| `/` | desktop | 100 | 100 | 100 | 100 | 0.4 s | 0.002 | 0 ms |
| `/atelier` | mobile | 100 | 100 | 100 | 100 | 1.5 s | 0 | 40–60 ms |
| `/atelier` | desktop | 100 | 100 | 100 | 100 | 0.4 s | 0 | 0 ms |

Mobile home varies between runs (95–98); LCP is the hero image, which is not preloaded.

### Screenshots (`docs/screenshots/`)
`desktop-1-homepage-hero`, `desktop-2-workspace`, `desktop-3-outfit-canvas`, `desktop-4-wardrobe-grid` (1440×900);
`mobile-1-homepage-hero`, `mobile-2-workspace`, `mobile-3-outfit-canvas`, `mobile-4-wardrobe-grid` (375×812).
Canvas/wardrobe shots use seeded sample looks, not live Claude output.

## Fixed during this QA pass
1. **Bundle regression (887 KB → 426 KB):** `useImageUpload` imported the Anthropic SDK into the browser. It now
   calls `/api/styling/*` (`services/imageOutfit.ts`); pure helper split to `lib/image/context.ts`.
2. **Duplicate Claude calls:** each upload ran two image analyses and two outfit generations (hook + `stylist.ts`).
   `ImageUploadZone analyze={null}` now stores only; `stylist.handleImageUpload` owns analysis.
3. **WCAG A — label-in-name (2.5.3):** removed `aria-label`s that differed from visible text on the CTAs, upload
   zone and look cards (look-card image alt now empty since the title is adjacent).
4. **WCAG AAA contrast (1.4.6):** `text-secondary` `#666666` → `#4d4d4d` (≥ 7:1 on white, #f5f5f5, ivory).
5. Added a visually hidden `<h1>` on `/atelier`; look-card title is `h2` (heading order); meta description, `robots.txt`.

## Known limitations
- **Live Claude calls were never exercised.** No API key in this environment; AI paths are covered by mocks.
  Prompt quality, latency (Opus + vision, up to 60 s) and cost are unmeasured.
- **`/api/styling/*` has no auth, rate limiting or spend cap.** Add one (e.g. Vercel Firewall rate limit, BotID, or
  per-IP limiter) before a public deploy.
- **Image size vs. Vercel body limit:** uploads up to 5 MB are sent as base64 JSON (~6.7 MB); Vercel functions
  accept ≈ 4.5 MB, so larger photos will fail in production. Needs client-side downscaling or blob upload.
- **Wardrobe personalisation is dead code:** `lib/recommendation/personalization.ts` accepts a profile, but
  `stylingApi.ts` never passes one. The "wardrobe" Claude sees is the product catalogue, not the user's saved looks.
- Garment images are placeholder gradients; no product imagery is attached to AI outfits.
- Uploaded images are session-only (not persisted); the "Mood Board" and "Style Quiz" buttons have no handlers.
- Legacy routes `/stylist`, `/workspace` and components using the canned `services/aiService.ts` still exist.
- **Screen readers:** semantics verified by axe and keyboard tests only; no NVDA/JAWS/VoiceOver pass was run.
- **axe "needs review":** hero `<h1>` contrast over the image gradient cannot be computed automatically — verify by eye.
- E2E runs against `vite preview` with mocked API; Lighthouse is a single-machine simulated run.
- Dev-only `vite.config.ts` middleware means `vite preview` has no API; use `vercel dev` or `npm run dev` for live calls.
