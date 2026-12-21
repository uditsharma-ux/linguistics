import { describe, expect, it } from 'vitest';
import { CATALOG, getGarment } from '../../../src/lib/styledna/catalog';
import {
  alternativesFor,
  buildLook,
  cheapestLook,
  composeLooks,
  swapGarment,
  totalOf,
  validateCombo,
} from '../../../src/lib/styledna/compose';
import { planEdits } from '../../../src/lib/styledna/edits';
import { applyPatch, parseBudget, parseRequest } from '../../../src/lib/styledna/intent';
import { activeFactors, scoreGarmentForDna } from '../../../src/lib/styledna/scoring';
import { DEFAULT_DNA, type StyleDNA } from '../../../src/lib/styledna/types';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const dna = (over: Partial<StyleDNA> = {}): StyleDNA => ({ ...DEFAULT_DNA, ...over });
const g = (id: string) => getGarment(id)!;

describe('catalogue integrity', () => {
  it('has 20 garments with unique ids and real photographs on disk', () => {
    expect(CATALOG).toHaveLength(20);
    expect(new Set(CATALOG.map((x) => x.id)).size).toBe(20);
    for (const item of CATALOG) {
      for (const path of item.images) {
        expect(existsSync(resolve('public', path.replace(/^\//, ''))), path).toBe(true);
      }
      expect(item.priceInr).toBeGreaterThan(0);
    }
  });

  it('describes the colour that is actually in the photograph', () => {
    expect(g('g-silk-dress').colorName).toBe('Burgundy');
    expect(g('g-wool-coat').colorName).toBe('Burgundy');
  });
});

describe('explainable scoring', () => {
  it('skips factors the user has no preference for and rescales to 100', () => {
    const d = dna({ palette: [], silhouettes: [], aesthetics: [], fit: null, occasions: ['evening'] });
    expect(activeFactors(d)).toEqual(['occasion']);
    const s = scoreGarmentForDna(g('g-silk-dress'), d);
    expect(s.factors).toHaveLength(1);
    expect(s.factors[0].max).toBeCloseTo(100);
    expect(s.score).toBe(100);
  });

  it('is fully determined by the user\u2019s choices and traceable per factor', () => {
    const d = dna({ palette: ['burgundy'], occasions: ['evening'], aesthetics: ['romantic'], silhouettes: ['fluid'], fit: 'regular' });
    const s = scoreGarmentForDna(g('g-silk-dress'), d);
    expect(s.score).toBe(100);
    expect(s.factors.every((f) => f.matched)).toBe(true);
    expect(Math.round(s.factors.reduce((a, f) => a + f.max, 0))).toBe(100);
    const miss = scoreGarmentForDna(g('g-moto-jacket'), d);
    expect(miss.score).toBeLessThan(40);
    expect(miss.factors.find((f) => f.id === 'palette')!.detail).toMatch(/outside your palette/);
  });

  it('scores garments the user owns on colour only', () => {
    const owned = { ...g('g-polo-shirt'), id: 'own-1', owned: true, priceInr: 0 };
    const s = scoreGarmentForDna(owned, dna({ palette: ['ivory'] }));
    expect(s.factors.map((f) => f.id)).toEqual(['palette']);
  });
});

describe('composer', () => {
  it('only returns complete, valid looks that respect the budget', () => {
    const r = composeLooks({ dna: dna({ budgetInr: 9000 }) });
    expect(r.looks.length).toBeGreaterThan(0);
    for (const l of r.looks) {
      expect(l.totalInr).toBeLessThanOrEqual(9000);
      expect(validateCombo(l.items.map((i) => i.garment)).ok).toBe(true);
      expect(l.totalInr).toBe(totalOf(l.items.map((i) => i.garment)));
    }
  });

  it('is deterministic', () => {
    const a = composeLooks({ dna: dna() });
    const b = composeLooks({ dna: dna() });
    expect(a.looks.map((l) => [l.id, l.score])).toEqual(b.looks.map((l) => [l.id, l.score]));
  });

  it('returns ranked, distinct looks', () => {
    const { looks } = composeLooks({ dna: dna({ budgetInr: 20000 }) });
    expect(looks).toHaveLength(3);
    expect(looks[0].score).toBeGreaterThanOrEqual(looks[1].score);
    expect(new Set(looks.map((l) => l.id)).size).toBe(3);
    expect(new Set(looks.map((l) => l.title)).size).toBe(3);
  });

  it('gives a meaningful empty state with the real minimum when the budget is too low', () => {
    const cheapest = cheapestLook({ dna: dna() })!;
    const r = composeLooks({ dna: dna({ budgetInr: 2000 }) });
    expect(r.looks).toHaveLength(0);
    expect(r.empty?.reason).toBe('budget');
    expect(r.empty?.minimumInr).toBe(cheapest.total);
    expect(cheapest.total).toBe(699 + 1199 + 1499); // polo + shorts + ballet flats
    expect(r.empty?.message).toContain('₹3,397');
    // and it becomes possible at exactly that amount
    expect(composeLooks({ dna: dna({ budgetInr: cheapest.total }) }).looks.length).toBeGreaterThan(0);
  });

  it('changing the palette changes the recommendation', () => {
    const base = composeLooks({ dna: dna({ palette: ['burgundy'], occasions: ['evening'], budgetInr: 20000 }) }).looks[0];
    const other = composeLooks({ dna: dna({ palette: ['indigo'], occasions: ['weekend'], budgetInr: 20000 }) }).looks[0];
    expect(base.id).not.toBe(other.id);
    expect(base.items.some((i) => i.garment.tones.includes('burgundy'))).toBe(true);
  });

  it('keeps locked garments in every look', () => {
    const lock = 'g-silk-dress';
    const { looks } = composeLooks({ dna: dna({ budgetInr: 20000 }), locks: [lock] });
    expect(looks.length).toBeGreaterThan(0);
    for (const l of looks) {
      expect(l.items.some((i) => i.garment.id === lock && i.locked)).toBe(true);
    }
  });

  it('reports conflicting locks instead of returning nothing silently', () => {
    const r = composeLooks({ dna: dna({ budgetInr: 25000 }), locks: ['g-silk-dress', 'g-white-shirt'] });
    expect(r.looks).toHaveLength(0);
    expect(r.empty?.reason).toBe('locks');
  });

  it('only pairs a belt with bottoms that have belt loops', () => {
    for (const l of composeLooks({ dna: dna({ budgetInr: 25000 }), constraints: { requireSlots: ['accessory'] }, limit: 8 }).looks) {
      const bottom = l.items.find((i) => i.garment.slot === 'bottom')!;
      expect(bottom.garment.beltLoops).toBe(true);
    }
  });

  it('includes owned garments at zero cost', () => {
    const owned = { ...g('g-white-shirt'), id: 'own-shirt', owned: true, priceInr: 0, image: '/x.jpg', images: ['/x.jpg'] };
    const d = dna({ palette: ['ivory'], budgetInr: 3500, occasions: ['work'] });
    const r = composeLooks({ dna: d, owned: [owned], locks: ['own-shirt'] });
    expect(r.looks.length).toBeGreaterThan(0);
    expect(r.looks[0].totalInr).toBe(totalOf(r.looks[0].items.map((i) => i.garment)));
    expect(r.looks[0].items.find((i) => i.garment.id === 'own-shirt')!.garment.owned).toBe(true);
  });
});

describe('alternatives and swapping', () => {
  const d = dna({ budgetInr: 12000 });
  const look = composeLooks({ dna: d }).looks[0];

  it('offers same-slot alternatives with honest price and score deltas', () => {
    const shoes = look.items.find((i) => i.garment.slot === 'shoes')!;
    const alts = alternativesFor(look, shoes.garment.id, { dna: d });
    expect(alts.length).toBeGreaterThan(0);
    for (const a of alts) {
      expect(a.scored.garment.slot).toBe('shoes');
      expect(a.priceDeltaInr).toBe(a.scored.garment.priceInr - shoes.garment.priceInr);
      const swapped = swapGarment(look, shoes.garment.id, a.scored.garment, { dna: d })!;
      expect(swapped.score - look.score).toBe(a.scoreDelta);
      expect(swapped.totalInr <= d.budgetInr).toBe(a.withinBudget);
    }
  });
});

describe('request parser', () => {
  it('reads occasion, budget in rupees and colours, and says what it understood', () => {
    const p = parseRequest('Dinner on Saturday in burgundy, under ₹8,000', DEFAULT_DNA);
    expect(p.dnaPatch.occasions).toEqual(['evening']);
    expect(p.dnaPatch.palette).toEqual(['burgundy']);
    expect(p.dnaPatch.budgetInr).toBe(8000);
    expect(p.understood.map((u) => u.label)).toEqual(expect.arrayContaining(['Occasion', 'Palette', 'Budget']));
  });

  it.each([
    ['₹5,000', 5000], ['rs 7500', 7500], ['under 10k', 10000], ['budget of 12000', 12000], ['6k', 6000], ['inr 9000', 9000],
  ])('parses budget %s', (text, expected) => {
    expect(parseBudget(text)?.value).toBe(expected);
  });

  it('clamps out-of-range budgets and says so', () => {
    const p = parseRequest('under ₹500', DEFAULT_DNA);
    expect(p.dnaPatch.budgetInr).toBe(2000);
    expect(p.notes.join(' ')).toMatch(/between/);
  });

  it('does not treat unrelated numbers as a budget', () => {
    expect(parseBudget('I have 3 meetings and a 2 hour flight')).toBeNull();
  });

  it('handles avoided colours', () => {
    const p = parseRequest('no black please', { ...DEFAULT_DNA, palette: ['ivory', 'noir'] });
    expect(p.dnaPatch.palette).toEqual(['ivory']);
  });

  it.each([
    ['swap the shoes', { type: 'swap', slot: 'shoes' }],
    ['make it cheaper', { type: 'cheaper' }],
    ['more formal', { type: 'formal' }],
    ['dress it down', { type: 'casual' }],
    ['add a layer', { type: 'addLayer' }],
    ['lock the top', { type: 'lock', slot: 'top' }],
    ['use the trench coat', { type: 'set', garmentId: 'g-trench-coat' }],
    ['show me something different', { type: 'shuffle' }],
    ['no belt', { type: 'noAccessory' }],
  ])('parses edit "%s"', (text, expected) => {
    expect(parseRequest(text, DEFAULT_DNA).edits).toContainEqual(expected);
  });

  it('reports nonsense as not understood instead of guessing', () => {
    const p = parseRequest('hello there', DEFAULT_DNA);
    expect(p.recognized).toBe(false);
    expect(p.edits).toEqual([]);
  });

  it('applies a patch without mutating the original', () => {
    const next = applyPatch(DEFAULT_DNA, { budgetInr: 5000 });
    expect(next.budgetInr).toBe(5000);
    expect(DEFAULT_DNA.budgetInr).toBe(12000);
  });
});

describe('edit plans', () => {
  const d = dna({ budgetInr: 20000 });
  const look = composeLooks({ dna: d }).looks[0];

  const run = (text: string, locks: string[] = []) => {
    const parsed = parseRequest(text, d);
    const plan = planEdits(parsed.edits, look, locks);
    if (plan.error || !plan.recompose) return { plan, next: null };
    const r = composeLooks({
      dna: d,
      locks: [...new Set([...locks, ...plan.tempLocks])],
      excluded: plan.excluded,
      constraints: plan.constraints,
    });
    return { plan, next: r.looks[0] ?? null };
  };

  it('swap changes only the requested slot', () => {
    const { next } = run('swap the shoes');
    expect(next).not.toBeNull();
    const before = look.items.find((i) => i.garment.slot === 'shoes')!.garment.id;
    const after = next!.items.find((i) => i.garment.slot === 'shoes')!.garment.id;
    expect(after).not.toBe(before);
    for (const i of look.items.filter((x) => x.garment.slot !== 'shoes')) {
      expect(next!.items.some((x) => x.garment.id === i.garment.id)).toBe(true);
    }
  });

  it('refuses to change a locked slot and explains why', () => {
    const shoes = look.items.find((i) => i.garment.slot === 'shoes')!.garment.id;
    const { plan } = run('swap the shoes', [shoes]);
    expect(plan.error).toMatch(/locked/);
  });

  it('cheaper produces a strictly cheaper look', () => {
    const { next } = run('make it cheaper');
    expect(next!.totalInr).toBeLessThan(look.totalInr);
  });

  it('adds a layer when asked', () => {
    const noLayer = composeLooks({ dna: d, constraints: { forbidSlots: ['layer'] } }).looks[0];
    const plan = planEdits(parseRequest('add a layer', d).edits, noLayer, []);
    const next = composeLooks({ dna: d, locks: plan.tempLocks, constraints: plan.constraints }).looks[0];
    expect(next.items.some((i) => i.garment.slot === 'layer')).toBe(true);
  });

  it('reports an edit with no look to act on', () => {
    expect(planEdits(parseRequest('swap the shoes', d).edits, null, []).error).toMatch(/no look/i);
  });
});

describe('looks are built from explicit pieces', () => {
  it('rebuilds a look from ids and recomputes score and total', () => {
    const items = ['g-silk-dress', 'g-ballet-flats', 'g-wool-coat'].map(g);
    const l = buildLook(items, { dna: dna({ budgetInr: 15000 }) });
    expect(l.totalInr).toBe(3499 + 1499 + 5999);
    expect(l.items.map((i) => i.garment.slot)).toEqual(['layer', 'dress', 'shoes']);
  });

  it('rejects structurally invalid combinations', () => {
    expect(validateCombo(['g-silk-dress', 'g-white-shirt', 'g-ballet-flats'].map(g)).ok).toBe(false);
    expect(validateCombo(['g-white-shirt', 'g-maxi-skirt'].map(g)).ok).toBe(false);
    expect(validateCombo(['g-white-shirt', 'g-maxi-skirt', 'g-ballet-flats', 'g-leather-belt'].map(g)).ok).toBe(false);
  });
});
