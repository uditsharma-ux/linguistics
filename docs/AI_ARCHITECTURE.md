# AI Architecture

> **Historical document.** Written for an earlier iteration of the project (before the Style DNA studio). It is kept for its QA history and no longer describes the current app. See `README.md` and `docs/STUDIO.md` for current behaviour.

How LINGUISTICS turns a chat message or a photo into an outfit with Claude.

## 1. Request flow

```
Browser (React + Zustand)
  services/stylist.ts            orchestration, retry, store updates
  services/stylingClient.ts      fetch → /api/styling/:action, 90 s client timeout
        │  POST JSON (same origin)
        ▼
/api/styling/[action].ts         Vercel function (prod)   ┐ both delegate to
vite.config.ts middleware        dev server (`npm run dev`)┘ src/server/stylingApi.ts
        │  handleStylingRequest(action, body)  → validates input, maps errors → HTTP status
        ▼
src/lib/anthropic/styling.ts     prompts, JSON schemas, type guards
src/lib/anthropic/client.ts      singleton Anthropic SDK client (reads ANTHROPIC_API_KEY)
        ▼
Claude API  (beta.messages.create)
```

`ANTHROPIC_API_KEY` is read only in the Node process. It is not `VITE_`-prefixed and the SDK is not in the
browser bundle (`grep -c anthropic dist/assets/*.js` → 0). Browser code reaches Claude only through `/api/styling/*`.

### Actions

| Action    | Body                         | Claude task                                                      | Response            |
|-----------|------------------------------|------------------------------------------------------------------|---------------------|
| `analyze` | `{ message }`                | Extract occasion, mood, body type, season, formality, colours    | `{ context }`       |
| `image`   | `{ imageUrl }` (data URL/https) | Vision: list garments, palette, style insights, implied context | `{ analysis }`      |
| `outfit`  | `{ context, wardrobe[] }`    | Compose 2–6 pieces from the supplied wardrobe, with rationale    | `{ outfit }`        |

Chat message: `analyze` → merge into accumulated `styleContext` → `outfit` → assistant message + look on canvas.
Photo: `image` → merge context → `outfit`. The "wardrobe" given to Claude is the in-stock catalogue
(`services/wardrobe.ts` → `data/products.ts`), not the user's saved looks.

## 2. Structured outputs

Every call goes through one helper, `requestJSON`:

- `output_config.format = { type: 'json_schema', schema }` — three schemas (`STYLE_CONTEXT_SCHEMA`,
  `IMAGE_ANALYSIS_SCHEMA`, `OUTFIT_SCHEMA`), all `additionalProperties: false` with every field `required`
  (nullable where the value may be absent).
- `output_config.effort = 'medium'`; model `claude-opus-5-5` (`DEFAULT_MODEL`); `max_tokens` 2 000 / 3 000 / 4 000.
- Defence in depth: the text is `JSON.parse`d, then checked by a hand-written type guard
  (`isStyleContext`, `isImageAnalysis`, `isRawOutfit`). A mismatch is `invalid_response`, never passed to the UI.
- Hallucination guard: garment ids in the outfit are looked up in the supplied wardrobe; unknown ids are dropped,
  and an outfit with no valid garments is rejected.
- Prompt hygiene: user text is wrapped in XML tags (`<client_message>`, `<style_context>`, `<wardrobe>`); input is
  trimmed and capped at 8 000 chars; the system prompt forbids body commentary and identifying people in photos.
- Refusals: the call opts into server-side refusal fallback (`betas: ['server-side-fallback-2026-07-01']`,
  `fallbacks: 'default'`). If the response still has `stop_reason: 'refusal'` it becomes `AIServiceError('refusal')`,
  which the UI shows as the stylist's reply rather than an error banner.

## 3. Error handling

One error type, `AIServiceError { code, message, status?, retryable, cause? }`, used on both sides.

| Code              | Source                                   | HTTP | Retryable | User-facing copy (`stylingErrors.ts`)            |
|-------------------|------------------------------------------|------|-----------|--------------------------------------------------|
| `missing_api_key` | env var unset                            | 500  | no        | "API key invalid—check environment"              |
| `authentication`  | SDK `AuthenticationError`                | 401  | no        | same                                             |
| `rate_limit`      | SDK `RateLimitError`                     | 429  | **yes**   | "Too many requests, please wait..."              |
| `timeout`         | SDK timeout / client abort               | 504  | **yes**   | "Styling analysis taking longer than expected..."|
| `connection`      | network failure                          | 502  | **yes**   | "Could not reach the styling service…"           |
| `refusal`         | `stop_reason: refusal`                   | 422  | no        | "The stylist declined this request."             |
| `invalid_response`| bad JSON / schema mismatch / `max_tokens`| 502  | yes (UI)  | "The stylist’s reply could not be read…"         |
| `invalid_input`   | empty/oversize input, bad image, bad body| 400  | no        | the validation message                           |
| `api_error`       | other API errors (5xx retryable)         | upstream status | 5xx only | "Service temporarily unavailable"        |

- Server: `toAIServiceError` maps SDK exceptions (subclasses before parents). Messages never contain the key,
  headers, or raw upstream text. The API returns `{ error: { code, message, retryable } }`.
- Client: `stylingClient.post` converts network failures, aborts, non-2xx bodies and unreadable bodies into
  `AIServiceError`. `stylist.run()` never throws: failures go to `store.aiError`, and the conversation panel shows a
  banner with **Retry** (`retryLastAction`), which clears on success. Covered by E2E (429 → banner → retry → outfit).

## 4. Rate limits and timeouts

| Layer | Setting |
|-------|---------|
| SDK   | `maxRetries: 2` (exponential backoff on 429/5xx/connection), `timeout: 60 000 ms` |
| Browser client | 90 s abort (longer than the SDK budget so the server's classified error wins) |
| Vercel function | `maxDuration: 60` in `vercel.json` |
| Input | message ≤ 8 000 chars (server), composer ≤ 500 chars (UI); image < 5 MB, JPG/PNG/WebP |
| UI    | one request at a time per store (`beginRequest`/`endRequest` drives the typing indicator) |

**Not implemented:** per-user/IP rate limiting, authentication, request quotas or cost caps on `/api/styling/*`.
Anyone who can reach the deployment can spend the API key. See Known Limitations.

## 5. Testing the AI path

- Unit: `tests/lib/anthropic/styling.test.ts` (mock SDK), `tests/server/*`, `tests/services/stylist.test.ts`.
- E2E (`npm run test:e2e`): the `/api/styling/*` routes are mocked with Playwright to exercise message → outfit,
  image → outfit (asserts exactly one `image` call per upload), 429 → Retry, and no-backend failure.
  **No test in this repo has called the live Claude API**; live behaviour (prompt quality, latency, cost) is unverified.
