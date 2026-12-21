/**
 * Explainable rule scoring.
 *
 * A garment's score is the share of the *active* factors it satisfies, scaled
 * to 100. A factor is active only if the user has a preference for it (a Style
 * DNA field they filled in) — so the score is always traceable to a choice.
 * Nothing here is learned, sampled or estimated; the same input always gives the
 * same output. This is deliberately NOT a confidence score.
 */
import {
  AESTHETIC_LABEL,
  FIT_LABEL,
  OCCASION_LABEL,
  SILHOUETTE_LABEL,
  TONE_LABEL,
  joinList,
} from './format';
import type { WardrobeProfile } from '../recommendation/personalization';
import { scoreGarment as wardrobeScore } from '../recommendation/personalization';
import {
  FITS,
  type Adjustment,
  type Factor,
  type FactorId,
  type Garment,
  type Look,
  type LookItem,
  type ScoredGarment,
  type StyleDNA,
} from './types';

/** Relative importance before normalisation. Active weights are rescaled to sum to 100. */
export const FACTOR_WEIGHT: Record<FactorId, number> = {
  palette: 25,
  occasion: 25,
  aesthetic: 15,
  silhouette: 15,
  fit: 10,
  memory: 10,
};

export const FACTOR_LABEL: Record<FactorId, string> = {
  palette: 'Palette',
  occasion: 'Occasion',
  aesthetic: 'Aesthetic',
  silhouette: 'Silhouette',
  fit: 'Fit',
  memory: 'Your saved looks',
};

/** Garments the user uploaded have no known attributes beyond colour. */
const UNKNOWN_FOR_OWNED: readonly FactorId[] = ['occasion', 'aesthetic', 'silhouette', 'fit'];

export function activeFactors(dna: StyleDNA, memory?: WardrobeProfile | null): FactorId[] {
  const ids: FactorId[] = [];
  if (dna.palette.length) ids.push('palette');
  if (dna.occasions.length) ids.push('occasion');
  if (dna.aesthetics.length) ids.push('aesthetic');
  if (dna.silhouettes.length) ids.push('silhouette');
  if (dna.fit) ids.push('fit');
  if (memory && memory.totalPieces > 0) ids.push('memory');
  return ids;
}

const intersect = <T,>(a: readonly T[], b: readonly T[]): T[] => a.filter((x) => b.includes(x));

function fitFraction(want: StyleDNA['fit'], have: Garment['fit']): number {
  if (!want) return 0;
  const d = Math.abs(FITS.indexOf(want) - FITS.indexOf(have));
  return d === 0 ? 1 : d === 1 ? 0.5 : 0;
}

/** Fraction (0–1) of one factor the garment satisfies, plus the plain-language reason. */
function evaluate(
  id: FactorId,
  g: Garment,
  dna: StyleDNA,
  memory?: WardrobeProfile | null,
): { fraction: number; detail: string } {
  switch (id) {
    case 'palette': {
      const hit = intersect(g.tones, dna.palette);
      return hit.length
        ? { fraction: 1, detail: `${g.colorName} sits in your palette (${joinList(hit.map((t) => TONE_LABEL[t].toLowerCase()))}).` }
        : { fraction: 0, detail: `${g.colorName} is outside your palette (${joinList(dna.palette.map((t) => TONE_LABEL[t].toLowerCase()))}).` };
    }
    case 'occasion': {
      const hit = intersect(g.occasions, dna.occasions);
      return hit.length
        ? { fraction: 1, detail: `Suits ${joinList(hit.map((o) => OCCASION_LABEL[o].toLowerCase()))}.` }
        : { fraction: 0, detail: `Not made for ${joinList(dna.occasions.map((o) => OCCASION_LABEL[o].toLowerCase()))}.` };
    }
    case 'aesthetic': {
      const hit = intersect(g.aesthetics, dna.aesthetics);
      return hit.length
        ? { fraction: 1, detail: `Reads as ${joinList(hit.map((a) => AESTHETIC_LABEL[a].toLowerCase()))}.` }
        : { fraction: 0, detail: `Not part of your ${joinList(dna.aesthetics.map((a) => AESTHETIC_LABEL[a].toLowerCase()))} direction.` };
    }
    case 'silhouette':
      return dna.silhouettes.includes(g.silhouette)
        ? { fraction: 1, detail: `${SILHOUETTE_LABEL[g.silhouette]} shape, as you chose.` }
        : { fraction: 0, detail: `${SILHOUETTE_LABEL[g.silhouette]} shape; you chose ${joinList(dna.silhouettes.map((s) => SILHOUETTE_LABEL[s].toLowerCase()))}.` };
    case 'fit': {
      const f = fitFraction(dna.fit, g.fit);
      const want = dna.fit ? FIT_LABEL[dna.fit].toLowerCase() : '';
      return {
        fraction: f,
        detail: f === 1 ? `${FIT_LABEL[g.fit]} fit, as you chose.` : f === 0.5 ? `${FIT_LABEL[g.fit]} fit, one step from ${want}.` : `${FIT_LABEL[g.fit]} fit; you prefer ${want}.`,
      };
    }
    case 'memory': {
      if (!memory) return { fraction: 0, detail: '' };
      const card = { id: g.id, type: g.slot, name: g.name, specifications: `${g.colorName} · ${g.material}`, why: '' };
      const raw = wardrobeScore(card, memory); // 1 … 2.75
      const fraction = Math.max(0, Math.min(1, (raw - 1) / 1.75));
      const saved = memory.savedCounts[g.id] ?? 0;
      return {
        fraction,
        detail: saved
          ? `You have saved this piece ${saved} ${saved === 1 ? 'time' : 'times'}.`
          : fraction > 0
            ? `${g.colorName} echoes colours already in your saved looks.`
            : 'Nothing in your saved looks relates to this piece yet.',
      };
    }
  }
}

export function scoreGarmentForDna(
  g: Garment,
  dna: StyleDNA,
  memory?: WardrobeProfile | null,
): ScoredGarment {
  const active = activeFactors(dna, memory).filter((f) => !(g.owned && UNKNOWN_FOR_OWNED.includes(f)));
  if (active.length === 0) return { garment: g, score: 0, factors: [] };
  const total = active.reduce((s, f) => s + FACTOR_WEIGHT[f], 0);
  const factors: Factor[] = active.map((id) => {
    const max = (FACTOR_WEIGHT[id] / total) * 100;
    const { fraction, detail } = evaluate(id, g, dna, memory);
    return { id, label: FACTOR_LABEL[id], max, points: max * fraction, detail, matched: fraction >= 1 };
  });
  const score = factors.reduce((s, f) => s + f.points, 0);
  return { garment: g, score: Math.round(score), factors };
}

/* ------------------------------------------------------------ look-level */

/** Penalties for combinations that fight each other. Always shown to the user. */
export function lookAdjustments(garments: Garment[]): Adjustment[] {
  const out: Adjustment[] = [];
  const dressed = garments.filter((g) => g.slot !== 'accessory' && !g.owned);
  if (dressed.length > 1) {
    const f = dressed.map((g) => g.formality);
    const spread = Math.max(...f) - Math.min(...f);
    if (spread >= 3) out.push({ label: `Formality ranges from ${Math.min(...f)} to ${Math.max(...f)} of 5`, points: -8 });
    else if (spread === 2) out.push({ label: `Formality ranges from ${Math.min(...f)} to ${Math.max(...f)} of 5`, points: -3 });
  }
  const tones = new Set(garments.filter((g) => g.slot !== 'accessory').flatMap((g) => g.tones));
  if (tones.size > 3) {
    out.push({ label: `${tones.size} different colour families in one look`, points: -Math.min(10, (tones.size - 3) * 5) });
  }
  return out;
}

export function summariseFactors(items: ScoredGarment[]): Factor[] {
  const ids = new Map<FactorId, { pts: number; max: number; n: number; matched: number }>();
  for (const it of items) {
    for (const f of it.factors) {
      const e = ids.get(f.id) ?? { pts: 0, max: 0, n: 0, matched: 0 };
      e.pts += f.points; e.max += f.max; e.n += 1; e.matched += f.matched ? 1 : 0;
      ids.set(f.id, e);
    }
  }
  return [...ids.entries()].map(([id, e]) => ({
    id,
    label: FACTOR_LABEL[id],
    points: e.pts / e.n,
    max: e.max / e.n,
    matched: e.matched === e.n,
    detail: `${e.matched} of ${e.n} pieces match`,
  }));
}

/** Score for an arbitrary set of scored garments: mean, then visible adjustments. */
export function scoreLook(items: ScoredGarment[]): { score: number; baseScore: number; adjustments: Adjustment[] } {
  const base = items.length ? items.reduce((s, i) => s + i.score, 0) / items.length : 0;
  const adjustments = lookAdjustments(items.map((i) => i.garment));
  const score = Math.max(0, Math.min(100, Math.round(base + adjustments.reduce((s, a) => s + a.points, 0))));
  return { score, baseScore: Math.round(base), adjustments };
}

/** One factual sentence per active factor — generated from the numbers, never invented. */
export function buildRationale(look: Pick<Look, 'items' | 'totalInr' | 'budgetInr' | 'adjustments'>, dna: StyleDNA): string {
  const n = look.items.length;
  const parts: string[] = [];
  const count = (id: FactorId): number => look.items.filter((i) => i.factors.find((f) => f.id === id)?.matched).length;
  const has = (id: FactorId): boolean => look.items.some((i) => i.factors.some((f) => f.id === id));
  if (has('palette')) parts.push(`${count('palette')} of ${n} pieces are in your palette (${joinList(dna.palette.map((t) => TONE_LABEL[t].toLowerCase()))}).`);
  if (has('occasion')) parts.push(`${count('occasion')} of ${n} suit ${joinList(dna.occasions.map((o) => OCCASION_LABEL[o].toLowerCase()))}.`);
  if (has('aesthetic')) parts.push(`${count('aesthetic')} of ${n} read as ${joinList(dna.aesthetics.map((a) => AESTHETIC_LABEL[a].toLowerCase()))}.`);
  if (has('silhouette')) parts.push(`${count('silhouette')} of ${n} have a ${joinList(dna.silhouettes.map((s) => SILHOUETTE_LABEL[s].toLowerCase()))} shape.`);
  const spare = look.budgetInr - look.totalInr;
  parts.push(spare >= 0 ? `Total ₹${Math.round(look.totalInr).toLocaleString('en-IN')}, ₹${Math.round(spare).toLocaleString('en-IN')} under your budget.` : 'Over budget.');
  for (const a of look.adjustments) parts.push(`${a.points} points: ${a.label.toLowerCase()}.`);
  return parts.join(' ');
}

export const asLookItem = (s: ScoredGarment, locked = false, aiWhy?: string): LookItem => ({ ...s, locked, aiWhy });
