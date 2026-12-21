/**
 * Look composer. Enumerates every structurally valid outfit from the pool,
 * drops anything over budget or breaking a lock/constraint, scores the rest with
 * the explainable rules in scoring.ts and returns the best, distinct looks.
 *
 * Deterministic: same input → same output. No randomness, no model calls.
 */
import { CATALOG } from './catalog';
import { inr } from './format';
import {
  asLookItem,
  buildRationale,
  scoreGarmentForDna,
  scoreLook,
  summariseFactors,
} from './scoring';
import type { WardrobeProfile } from '../recommendation/personalization';
import type {
  Alternative,
  ComposeResult,
  Garment,
  Look,
  LookSource,
  ScoredGarment,
  Slot,
  StyleDNA,
} from './types';

export interface Constraints {
  /** Average formality (1–5) of the clothes, excluding accessories. */
  minFormality?: number;
  maxFormality?: number;
  requireSlots?: Slot[];
  forbidSlots?: Slot[];
  /** A tighter ceiling than the DNA budget (used by "make it cheaper"). */
  maxTotalInr?: number;
}

export interface ComposeInput {
  dna: StyleDNA;
  /** Garments the user owns (uploaded). The catalogue is always included. */
  owned?: Garment[];
  locks?: string[];
  excluded?: string[];
  constraints?: Constraints;
  memory?: WardrobeProfile | null;
  limit?: number;
}

export const SLOT_ORDER: readonly Slot[] = ['layer', 'dress', 'top', 'bottom', 'shoes', 'accessory'];

const bySlotOrder = (a: Garment, b: Garment): number => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot);

const priceOf = (g: Garment): number => (g.owned ? 0 : g.priceInr);
export const totalOf = (gs: Garment[]): number => gs.reduce((s, g) => s + priceOf(g), 0);

export const poolFor = (input: Pick<ComposeInput, 'owned' | 'excluded'>): Garment[] => {
  const ex = new Set(input.excluded ?? []);
  return [...CATALOG, ...(input.owned ?? [])].filter((g) => !ex.has(g.id));
};

/* ------------------------------------------------------------- validity */

export interface Validity {
  ok: boolean;
  reason?: string;
}

/** A complete look is a dress OR top+bottom, plus shoes; at most one layer and one accessory. */
export function validateCombo(gs: Garment[]): Validity {
  const n = (s: Slot): number => gs.filter((g) => g.slot === s).length;
  const dress = n('dress');
  if (dress > 1) return { ok: false, reason: 'Only one dress per look.' };
  if (dress === 1 && (n('top') > 0 || n('bottom') > 0)) return { ok: false, reason: 'A dress replaces the top and bottom.' };
  if (dress === 0 && (n('top') !== 1 || n('bottom') !== 1)) return { ok: false, reason: 'A look needs one top and one bottom, or a dress.' };
  if (n('shoes') !== 1) return { ok: false, reason: 'A look needs exactly one pair of shoes.' };
  if (n('layer') > 1) return { ok: false, reason: 'Only one layer per look.' };
  if (n('accessory') > 1) return { ok: false, reason: 'Only one accessory per look.' };
  const belt = gs.find((g) => g.slot === 'accessory');
  if (belt) {
    const bottom = gs.find((g) => g.slot === 'bottom');
    if (!bottom || !bottom.beltLoops) return { ok: false, reason: 'A belt needs trousers, jeans or shorts with belt loops.' };
  }
  return { ok: true };
}

function meetsConstraints(gs: Garment[], c: Constraints | undefined): boolean {
  if (!c) return true;
  const has = (s: Slot): boolean => gs.some((g) => g.slot === s);
  if (c.requireSlots?.some((s) => !has(s))) return false;
  if (c.forbidSlots?.some((s) => has(s))) return false;
  const clothes = gs.filter((g) => g.slot !== 'accessory');
  if (clothes.length && (c.minFormality !== undefined || c.maxFormality !== undefined)) {
    const avg = clothes.reduce((s, g) => s + g.formality, 0) / clothes.length;
    if (c.minFormality !== undefined && avg < c.minFormality) return false;
    if (c.maxFormality !== undefined && avg > c.maxFormality) return false;
  }
  return true;
}

/* ---------------------------------------------------------- enumeration */

function* enumerate(pool: Garment[], c: Constraints | undefined): Generator<Garment[]> {
  const slot = (s: Slot): Garment[] => pool.filter((g) => g.slot === s);
  const shoes = slot('shoes');
  const layers: (Garment | null)[] = c?.forbidSlots?.includes('layer') ? [null] : c?.requireSlots?.includes('layer') ? slot('layer') : [null, ...slot('layer')];
  const accs: (Garment | null)[] = c?.forbidSlots?.includes('accessory') ? [null] : c?.requireSlots?.includes('accessory') ? slot('accessory') : [null, ...slot('accessory')];
  const cores: Garment[][] = [
    ...slot('dress').flatMap((d) => shoes.map((s) => [d, s])),
    ...slot('top').flatMap((t) => slot('bottom').flatMap((b) => shoes.map((s) => [t, b, s]))),
  ];
  for (const core of cores) {
    for (const layer of layers) {
      for (const acc of accs) {
        const combo = [...core, ...(layer ? [layer] : []), ...(acc ? [acc] : [])];
        if (!validateCombo(combo).ok) continue;
        if (!meetsConstraints(combo, c)) continue;
        yield combo;
      }
    }
  }
}

/* ---------------------------------------------------------------- build */

export function lookId(gs: Garment[]): string {
  return `look:${gs.map((g) => g.id).sort().join('+')}`;
}

function titleFor(gs: Garment[]): string {
  const dress = gs.find((g) => g.slot === 'dress');
  if (dress) return dress.name;
  const top = gs.find((g) => g.slot === 'top');
  const bottom = gs.find((g) => g.slot === 'bottom');
  return top && bottom ? `${top.name} & ${bottom.name}` : (gs[0]?.name ?? 'Look');
}

/** Builds a scored look from an explicit set of garments (used by composing, swapping, AI picks and loading saved looks). */
export function buildLook(
  gs: Garment[],
  input: Pick<ComposeInput, 'dna' | 'locks' | 'memory'>,
  source: LookSource = 'rules',
  extra: { aiWhy?: Record<string, string>; aiRationale?: string; title?: string } = {},
): Look {
  const ordered = [...gs].sort(bySlotOrder);
  const locks = new Set(input.locks ?? []);
  const scored: ScoredGarment[] = ordered.map((g) => scoreGarmentForDna(g, input.dna, input.memory));
  const items = scored.map((s) => asLookItem(s, locks.has(s.garment.id), extra.aiWhy?.[s.garment.id]));
  const { score, baseScore, adjustments } = scoreLook(scored);
  const totalInr = totalOf(ordered);
  const look: Look = {
    id: lookId(ordered),
    title: extra.title ?? titleFor(ordered),
    items,
    totalInr,
    budgetInr: input.dna.budgetInr,
    score,
    baseScore,
    adjustments,
    factorSummary: summariseFactors(scored),
    source,
    rationale: '',
    aiRationale: extra.aiRationale,
    createdAt: new Date().toISOString(),
  };
  look.rationale = buildRationale(look, input.dna);
  return look;
}

const shared = (a: Look, b: Look): number => {
  const B = new Set(b.items.map((i) => i.garment.id));
  return a.items.filter((i) => B.has(i.garment.id)).length;
};

/* -------------------------------------------------------------- compose */

export function composeLooks(input: ComposeInput): ComposeResult {
  const limit = input.limit ?? 3;
  const locks = input.locks ?? [];
  const pool = poolFor(input);
  const ceiling = Math.min(input.dna.budgetInr, input.constraints?.maxTotalInr ?? Infinity);
  const lockSet = new Set(locks);

  const all: Garment[][] = [];
  let cheapest = Infinity;
  for (const combo of enumerate(pool, input.constraints)) {
    if (locks.length && !locks.every((id) => combo.some((g) => g.id === id))) continue;
    const total = totalOf(combo);
    cheapest = Math.min(cheapest, total);
    if (total <= ceiling) all.push(combo);
  }

  if (all.length === 0) {
    if (Number.isFinite(cheapest)) {
      return {
        looks: [],
        candidateCount: 0,
        empty: {
          reason: 'budget',
          minimumInr: cheapest,
          message: `Nothing complete fits ${inr(ceiling)}. The lowest-priced complete look is ${inr(cheapest)}.`,
        },
      };
    }
    const lockedGarments = pool.filter((g) => lockSet.has(g.id));
    const conflict = lockedGarments.length > 1 && hasSlotClash(lockedGarments);
    return {
      looks: [],
      candidateCount: 0,
      empty: conflict
        ? { reason: 'locks', message: 'Your locked pieces cannot be worn together. Unlock one to continue.' }
        : { reason: 'exclusions', message: 'No look satisfies every request. Try unlocking a piece or relaxing a request.' },
    };
  }

  const scoredLooks = all.map((c) => buildLook(c, { ...input, locks }, 'rules'));
  scoredLooks.sort((a, b) => b.score - a.score || a.totalInr - b.totalInr || a.id.localeCompare(b.id));

  // Distinct looks: first demand at most one shared piece, then two, then just fill.
  const picked: Look[] = [];
  for (const maxShared of [1, 2, Infinity]) {
    for (const l of scoredLooks) {
      if (picked.length === limit) break;
      if (!picked.includes(l) && picked.every((p) => shared(p, l) <= maxShared)) picked.push(l);
    }
  }

  // Titles must be unique within a result so looks can be told apart when comparing.
  const seen = new Map<string, number>();
  for (const l of picked) {
    const layer = l.items.find((i) => i.garment.slot === 'layer');
    if (seen.has(l.title) && layer) l.title = `${l.title} + ${layer.garment.name}`;
    const n = (seen.get(l.title) ?? 0) + 1;
    seen.set(l.title, n);
    if (n > 1) l.title = `${l.title} (${['', 'II', 'III', 'IV'][n - 1] ?? n})`;
  }

  return { looks: picked, empty: null, candidateCount: all.length };
}

function hasSlotClash(gs: Garment[]): boolean {
  const slots = gs.map((g) => g.slot);
  if (new Set(slots).size !== slots.length) return true;
  return slots.includes('dress') && (slots.includes('top') || slots.includes('bottom'));
}

/* --------------------------------------------------------- alternatives */

/** Same-slot replacements for one garment in a look, scored in the context of the whole look. */
export function alternativesFor(look: Look, garmentId: string, input: ComposeInput, limit = 4): Alternative[] {
  const current = look.items.find((i) => i.garment.id === garmentId);
  if (!current) return [];
  const pool = poolFor(input);
  const others = look.items.filter((i) => i.garment.id !== garmentId).map((i) => i.garment);
  const ceiling = Math.min(input.dna.budgetInr, input.constraints?.maxTotalInr ?? Infinity);
  const out: Alternative[] = [];
  for (const g of pool) {
    if (g.slot !== current.garment.slot || g.id === garmentId) continue;
    const combo = [...others, g];
    if (!validateCombo(combo).ok) continue;
    const scored = combo.map((x) => scoreGarmentForDna(x, input.dna, input.memory));
    const { score } = scoreLook(scored);
    const total = totalOf(combo);
    out.push({
      scored: scoreGarmentForDna(g, input.dna, input.memory),
      priceDeltaInr: priceOf(g) - priceOf(current.garment),
      scoreDelta: score - look.score,
      withinBudget: total <= ceiling,
    });
  }
  out.sort(
    (a, b) =>
      Number(b.withinBudget) - Number(a.withinBudget) ||
      b.scoreDelta - a.scoreDelta ||
      a.priceDeltaInr - b.priceDeltaInr ||
      a.scored.garment.id.localeCompare(b.scored.garment.id),
  );
  return out.slice(0, limit);
}

/** Replace one garment inside a look and rebuild it. Returns null if the swap is not a valid look. */
export function swapGarment(look: Look, garmentId: string, replacement: Garment, input: Pick<ComposeInput, 'dna' | 'locks' | 'memory'>): Look | null {
  const next = look.items.map((i) => (i.garment.id === garmentId ? replacement : i.garment));
  if (!validateCombo(next).ok) return null;
  return buildLook(next, input, 'rules');
}

/** The cheapest complete look, ignoring budget (for empty states and tests). */
export function cheapestLook(input: ComposeInput): { total: number; garments: Garment[] } | null {
  let best: { total: number; garments: Garment[] } | null = null;
  for (const combo of enumerate(poolFor(input), input.constraints)) {
    const total = totalOf(combo);
    if (!best || total < best.total) best = { total, garments: combo };
  }
  return best;
}
