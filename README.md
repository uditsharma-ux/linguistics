# LINGUISTICS

An AI-first personal fashion stylist, designed as a product case study. You describe an occasion, a budget in rupees and the colours you like. LINGUISTICS builds a complete outfit, shows why each piece was chosen, and lets you change it piece by piece.

**Live preview (public, no sign-in):** https://linguistics-git-design-cinematic-ai-stylist-linguistic4.vercel.app
**Author:** Udit Kumar Sharma, UI/UX and AI product designer, New Delhi.

| Desktop, home | Desktop, studio |
|---|---|
| ![Home at 1440px](docs/screenshots/desktop-1440-home.jpg) | ![Studio at 1440px](docs/screenshots/desktop-1440-studio.jpg) |

| Mobile, home | Mobile, stylist | Mobile, look | Mobile, Style DNA |
|---|---|---|---|
| ![Home at 390px](docs/screenshots/mobile-390-home.jpg) | ![Stylist chat at 390px](docs/screenshots/mobile-390-studio-chat.jpg) | ![Look at 390px](docs/screenshots/mobile-390-studio-look.jpg) | ![Style DNA at 390px](docs/screenshots/mobile-390-style-dna.jpg) |

Screenshots were taken from the deployed build.

## Is this real AI? Read this first

The public demo is an **interactive demo driven by a rule-based engine, not an AI model**. The interface says so (an "Interactive demo" indicator plus a "How it works" note), and every look and chat message is labelled with its source: **Rule-based**, **Claude-assisted** or **Yours**.

An optional Claude path exists in the code. It runs only on the server and only when an `ANTHROPIC_API_KEY` is configured. **No key is configured on the preview, so Claude is never called there.** The Claude path has been tested only against a mocked model, never against the live API.

## Product problem

Shopping for an outfit usually means one of two bad options. Search and filter tools return thousands of items and leave the assembling to you. Generic chatbots describe an outfit in prose, ignore your budget, and give you nothing to adjust. People who want help dressing for a specific occasion need three things together:

1. A complete, valid outfit (not a list of items).
2. A reason for each choice they can inspect.
3. Control, so that changing one piece doesn't throw away everything else.

## UX decisions

- **Conversation to artefact.** Chat is the input. The outfit is the output and stays on screen. The studio has three columns on desktop (Stylist, Look, Style DNA with saved looks). On mobile it becomes four tabs.
- **Style DNA is something you edit, not a quiz.** Palette, occasion, aesthetic, silhouette, fit and budget are controls. Each change shows a "What changed" diff, so the effect of a preference is visible. Until you choose something, the screen is labelled as a sample profile.
- **Honest scores.** A look's score is rule points from visible factors. It isn't a confidence figure. "Why this look" lists the points each factor contributed.
- **Locks make edits safe.** Lock a piece, then swap, ask for something cheaper or more formal, and the locked piece survives.
- **Failure states give a next step.** If the budget can't produce a complete outfit, the studio states the cheapest possible look (₹3,397) and offers a one-tap budget raise.
- **Provenance everywhere.** Where a result came from is always visible, so the demo can't be mistaken for a live model.
- **Cinematic, restrained visual identity.** Real photography, Playfair Display and Inter, a deep neutral palette, and motion used for depth (hero parallax, a pointer tilt on fine pointers) rather than decoration.
- **Mobile first.** Tested from 320px to 1440px, with touch targets of at least 44px.

## Recommendation architecture

```
 chat message / Style DNA controls
        │
        ▼
 intent parser ──► DNA profile (palette, occasion, aesthetic, silhouette, fit, budget)
        │
        ▼
 candidate pieces (20 sample garments, illustrative INR prices)
        │   structural rules: dress OR top+bottom, one pair of shoes,
        │   at most one layer, at most one accessory, within budget, locks kept
        ▼
 scoring: palette 25 · occasion 25 · aesthetic 15 · silhouette 15 · fit 10 · saved looks 10
        │   unchosen factors are skipped and the rest re-weighted to 100
        ▼
 best look + alternatives + "why this look"       source: rules
        │
        └─ optional, server-side only, when a key exists:
           Claude picks from the engine's shortlist
           client re-validates (budget, locks, structure, ids)
           invalid pick → fall back to rules, with a visible note    source: claude
```

- The engine in `src/lib/styledna/*` is pure and deterministic. The same inputs give the same look.
- Edits (swap, lock, cheaper, more formal, add a layer) are always rule-based.
- `src/server/stylingApi.ts` is shared by the Vite dev middleware and the Vercel function `api/styling/[action].ts`. The `status` action only reports whether a key exists. It never calls a model.
- Details: [`docs/STUDIO.md`](docs/STUDIO.md).

## Features

| Feature | What it does today |
|---|---|
| Homepage | Cinematic hero with parallax, a prompt box that opens the studio with your request, a live Style DNA demo, and a gallery. |
| Stylist chat | Keyword-based parsing of occasion, colours, budget and edit requests. Replies are labelled by source. Unrecognised input gets an honest "did not recognise" reply. |
| Look canvas | A complete outfit with a running total, a score, and the reasons for each piece. |
| Garment replacement | Per-piece "Alternatives" with the score change for each. Locks survive swaps. |
| Style DNA | Editable preferences with a diff of what changed. A budget of ₹2,000 to ₹25,000 in ₹500 steps. |
| Saved looks | Save, compare, delete. Persisted in the browser (localStorage). Saved looks feed back into scoring. |
| Your clothes | Upload a JPG, PNG or WebP, tag it by hand, and use it in looks. Other file types are rejected with a message. |
| Accessibility | axe-core is clean on both pages at six widths. Keyboard and focus tested. Not tested with a screen reader. |

## Verification

All figures are from the final commits.

- Unit and component tests: `npm test` passes **200 of 200** (12 files). `npm run lint` and `npm run build` are clean.
- Browser journeys (Playwright, `e2e/`): 27 of 27 on desktop and on mobile against the dev server, a mocked-model run 9 of 9, and a regression journey (`e2e/regression.py`, 16 of 16) covering five reloads, back navigation, explicit garment requirements and saved-look persistence.
- Deployed preview, checked in a real Chrome session: a 23-step user journey passes. A 12-combination audit from 320px to 1440px found no overflow, broken images or targets under 44px. axe is clean on the homepage and all four studio tabs.
- Public access: the preview was fetched without credentials (no cookies, no login redirect) and returned 200 on `/`, `/atelier` and `POST /api/styling/status` (`{"ai":false}`).

## Limitations

- Claude has never been called live. The AI path is verified against a mock only.
- The catalogue is 20 sample garments with illustrative prices. Nothing is for sale and there are no real product links.
- The request parser is keyword-based. It handles the phrasing patterns it was written for, not free-form language.
- Uploaded clothes are scored on colour only and tagged by hand unless the Claude path is connected.
- Rate limiting on `/api/styling/*` is a basic in-memory limiter, not a spend cap. See "Security notes" below before ever enabling a paid key.
- Garment requirements are matched against a 20-piece catalogue. "Black trousers" does not exist in it, so the studio says so and proposes the closest piece instead.
- No screen-reader testing (VoiceOver, NVDA, JAWS) has been done.
- `vite preview` has no API route. Use `npm run dev` for the full app locally.
- `docs/FEATURES.md` and `docs/AI_ARCHITECTURE.md` describe an earlier iteration and are marked as historical.

## Security notes

The API handler (`api/styling/[action].ts`, helpers in `src/server/middleware.ts`) has an in-memory rate limiter on the model-backed actions: **10 requests per minute and 2 in flight per client**, answered with HTTP 429. The `status` action never calls a model and bypasses it. Request bodies are size-checked (images up to about 5 MB).

What it does not do, so do not treat it as protection for a paid key:

- **It is per server instance.** State lives in a `Map` in memory. Vercel runs several instances and recycles them, so counters reset and are not shared. The real limit is looser than 10 per minute.
- **It is keyed on the `x-forwarded-for` header** (first address), falling back to `unknown`, which makes every anonymous caller share one bucket. Behind Vercel the header is set by the platform, but the limiter itself does not verify it.
- **It is not a spend cap or authentication.** There are no accounts, quotas per day or budget alerts. Anyone who can reach the URL can call the endpoint up to the limit.
- It has not been load-tested.

The public preview has **no Anthropic key**, so none of the model-backed actions can spend money: `status` reports `{"ai":false}` and the others return an error. Before enabling a paid key, add a durable, shared limiter (Vercel Firewall rate limiting or a store-backed counter), BotID or authentication, and a provider-side spend limit.

## Run it

```bash
git clone https://github.com/uditsharma-ux/linguistics.git
cd linguistics
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest
npm run lint
npm run build
```

Browser checks (Python Playwright) are described in [`e2e/README.md`](e2e/README.md).

### Optional: enable Claude

Set `ANTHROPIC_API_KEY` in `.env` (see `.env.example`) or in the host's environment variables. The key is read only on the server. Never prefix it with `VITE_`. Using it incurs API costs, so it is **off** in the public demo.

## Stack

React 18, TypeScript, Vite, Tailwind CSS, Zustand (persisted), framer-motion, react-router-dom, Vitest, oxlint. Fonts are self-hosted (`@fontsource-variable/playfair-display` and `@fontsource-variable/inter`). Deployed on Vercel.

## License

MIT
