# Studio and Style DNA

- `src/lib/styledna/*`: pure, deterministic engine (catalog of 20 sample garments, scoring, composition, request parser, edit planner, diff).
- Scoring: palette 25, occasion 25, aesthetic 15, silhouette 15, fit 10, saved looks 10. Factors the user has not chosen are skipped and the rest re-weighted to 100. Scores are rule points, not confidence.
- Provenance: every look and message carries `source: 'rules' | 'claude'`. Claude is used only when the server reports a key (`POST /api/styling/status`). The client re-validates Claude's pick (budget, locks, structure, ids in the engine's shortlist) and falls back to rules with a visible note.
- Edits (swap, lock, cheaper, formal, layer) are always rule-based.
- Catalog prices are illustrative INR values. Nothing is for sale.
- Browser checks: see `e2e/README.md`.
