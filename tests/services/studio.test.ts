// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getGarment } from '../../src/lib/styledna/catalog';
import { DEFAULT_DNA } from '../../src/lib/styledna/types';
import { checkAiPick, initStudio, resetStudioServiceForTests, sendMessage } from '../../src/services/studio';
import { useStudioStore } from '../../src/store/studioStore';
import { useWardrobeStore } from '../../src/store/wardrobeStore';

const pool = ['g-silk-dress', 'g-ballet-flats', 'g-wool-coat', 'g-white-shirt', 'g-trousers', 'g-moto-jacket'].map((id) => getGarment(id)!);

function resetStore(): void {
  localStorage.clear();
  useWardrobeStore.getState().clearWardrobe();
  useStudioStore.setState({
    dna: DEFAULT_DNA, dnaTouched: false, locks: [], owned: [], savedLooks: [], messages: [], activeMeta: null,
    diff: null, compare: null, pending: false, notice: null, ai: { checked: false, available: false },
  });
  useStudioStore.getState().recompose();
}

beforeEach(() => { resetStudioServiceForTests(); resetStore(); });
afterEach(() => { vi.unstubAllGlobals(); });

const lastAssistant = () => [...useStudioStore.getState().messages].reverse().find((m) => m.role === 'assistant')!;

describe('checkAiPick (the model is never trusted with hard rules)', () => {
  const rules = { budgetInr: 12000, locks: [] as string[] };
  it('accepts a valid in-budget outfit', () => {
    expect(checkAiPick(['g-silk-dress', 'g-ballet-flats'], pool, rules).ok).toBe(true);
  });
  it('rejects ids that are not in the shortlist', () => {
    const r = checkAiPick(['g-silk-dress', 'g-made-up'], pool, rules);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/not in the shortlist/);
  });
  it('rejects an outfit over budget', () => {
    const r = checkAiPick(['g-silk-dress', 'g-ballet-flats', 'g-wool-coat'], pool, { ...rules, budgetInr: 8000 });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/over your ₹8,000 budget/);
  });
  it('rejects an outfit that drops a locked piece', () => {
    expect(checkAiPick(['g-silk-dress', 'g-ballet-flats'], pool, { ...rules, locks: ['g-wool-coat'] }).reason).toMatch(/locked/);
  });
  it('rejects incomplete or malformed outfits', () => {
    expect(checkAiPick(['g-silk-dress'], pool, rules).ok).toBe(false);
    expect(checkAiPick(['g-silk-dress', 'g-white-shirt', 'g-ballet-flats'], pool, rules).ok).toBe(false);
    expect(checkAiPick(['g-silk-dress', 'g-silk-dress', 'g-ballet-flats'], pool, rules).ok).toBe(false);
  });
});

describe('rules mode (no AI connected)', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('no api'))); });

  it('treats an unreachable API as "no AI" without throwing', async () => {
    await initStudio();
    expect(useStudioStore.getState().ai).toEqual({ checked: true, available: false });
  });

  it('applies a request to Style DNA, composes a look, and labels the reply as rules', async () => {
    await sendMessage('Office week, minimal, under ₹8k');
    const s = useStudioStore.getState();
    expect(s.dna.occasions).toEqual(['work']);
    expect(s.dna.budgetInr).toBe(8000);
    expect(s.activeLook!.totalInr).toBeLessThanOrEqual(8000);
    expect(s.activeLook!.source).toBe('rules');
    const m = lastAssistant();
    expect(m.source).toBe('rules');
    expect(m.understood!.map((u) => u.label)).toEqual(expect.arrayContaining(['Occasion', 'Budget']));
    expect(m.content).toMatch(/₹/);
  });

  it('never calls the network in rules mode', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    await sendMessage('Dinner on Saturday');
    expect(f).not.toHaveBeenCalled();
  });

  it('shows a meaningful empty state when the budget is too low', async () => {
    await sendMessage('dinner under ₹2,000');
    const s = useStudioStore.getState();
    expect(s.activeLook).toBeNull();
    expect(s.empty?.reason).toBe('budget');
    expect(lastAssistant().content).toMatch(/lowest-priced complete look is ₹3,397/);
  });

  it('edits the current look: swap, lock, cheaper', async () => {
    await sendMessage('Dinner on Saturday under ₹12000');
    const before = useStudioStore.getState().activeLook!;
    const shoesBefore = before.items.find((i) => i.garment.slot === 'shoes')!.garment.id;

    await sendMessage('swap the shoes');
    const swapped = useStudioStore.getState().activeLook!;
    expect(swapped.items.find((i) => i.garment.slot === 'shoes')!.garment.id).not.toBe(shoesBefore);

    await sendMessage('lock the shoes');
    expect(useStudioStore.getState().locks).toHaveLength(1);
    await sendMessage('swap the shoes');
    expect(lastAssistant().content).toMatch(/locked/);

    const total = useStudioStore.getState().activeLook!.totalInr;
    await sendMessage('make it cheaper');
    expect(useStudioStore.getState().activeLook!.totalInr).toBeLessThan(total);
    // user's locked shoes survived every edit
    expect(useStudioStore.getState().activeLook!.items.some((i) => i.locked && i.garment.slot === 'shoes')).toBe(true);
  });

  it('says plainly when it does not understand', async () => {
    await sendMessage('hello there');
    expect(lastAssistant().content).toMatch(/did not recognise/);
  });

  it('refuses an edit when there is no look yet', async () => {
    await sendMessage('dinner under ₹2,000'); // leaves no look
    await sendMessage('swap the shoes');
    expect(lastAssistant().content).toMatch(/no look/i);
  });
});

describe('AI mode (API mocked; no live model call was made)', () => {
  const okJson = (data: unknown) => ({ ok: true, status: 200, json: async () => data });
  const errJson = (status: number, code: string) => ({ ok: false, status, json: async () => ({ error: { code, message: 'x', retryable: true } }) });

  function mockApi(handlers: Record<string, (body: Record<string, unknown>) => unknown>) {
    const calls: { action: string; body: Record<string, unknown> }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      const action = url.split('/').pop()!;
      const body = JSON.parse(String(init.body)) as Record<string, unknown>;
      calls.push({ action, body });
      return (handlers[action] ?? (() => errJson(404, 'invalid_input')))(body);
    }));
    return calls;
  }
  const outfit = (ids: string[]) => ({
    outfit: {
      id: 'o1', category: 'Evening', title: 'Quiet Burgundy', description: 'A slip dress with flats.',
      rationale: 'The burgundy carries the evening.',
      garments: ids.map((id) => ({ id, type: 'x', name: getGarment(id)!.name, specifications: '', why: `Why ${id}` })),
    },
  });

  it('detects a connected model', async () => {
    mockApi({ status: () => okJson({ ai: true }) });
    await initStudio();
    expect(useStudioStore.getState().ai.available).toBe(true);
  });

  it('uses Claude\u2019s validated pick and labels it as Claude', async () => {
    const calls = mockApi({ status: () => okJson({ ai: true }), outfit: () => okJson(outfit(['g-silk-dress', 'g-ballet-flats'])) });
    await initStudio();
    await sendMessage('Dinner in burgundy, under ₹9,000');
    const s = useStudioStore.getState();
    expect(s.activeLook!.source).toBe('claude');
    expect(s.activeLook!.items.map((i) => i.garment.id).sort()).toEqual(['g-ballet-flats', 'g-silk-dress']);
    expect(s.activeLook!.items.find((i) => i.garment.id === 'g-silk-dress')!.aiWhy).toBe('Why g-silk-dress');
    expect(lastAssistant().source).toBe('claude');
    // the model is told the hard rules
    const call = calls.find((c) => c.action === 'outfit')!;
    expect(call.body.budgetInr).toBe(9000);
    // and only ever sees the engine's shortlist (all priced, all within the catalogue)
    expect((call.body.wardrobe as unknown[]).length).toBeGreaterThan(2);
  });

  it('rejects a Claude pick that breaks the budget, and says so', async () => {
    let attempted = 0;
    mockApi({
      status: () => okJson({ ai: true }),
      // A model that ignores the budget: picks the priciest valid outfit from the shortlist it was sent.
      outfit: (body) => {
        const cards = body.wardrobe as { id: string; type: string }[];
        const price = (id: string) => getGarment(id)!.priceInr;
        const best = (slot: string) => cards.filter((c) => getGarment(c.id)!.slot === slot).sort((a, b) => price(b.id) - price(a.id))[0];
        const ids = [best('top'), best('bottom'), best('shoes'), best('layer')].filter(Boolean).map((c) => c.id);
        attempted = ids.reduce((sum, id) => sum + price(id), 0);
        return okJson(outfit(ids));
      },
    });
    await initStudio();
    await sendMessage('Dinner under ₹4,000');
    expect(attempted).toBeGreaterThan(4000); // the mock really did break the budget
    const s = useStudioStore.getState();
    expect(s.activeLook!.source).toBe('rules');
    expect(s.activeLook!.totalInr).toBeLessThanOrEqual(4000);
    expect(s.messages.map((m) => m.content).join('\n')).toMatch(/Claude's pick was rejected because it came to ₹[\d,]+, over your ₹4,000 budget/);
    expect(lastAssistant().source).toBe('rules');
  });

  it('falls back to rules, and says why, when the AI call fails', async () => {
    mockApi({ status: () => okJson({ ai: true }), outfit: () => errJson(429, 'rate_limit') });
    await initStudio();
    await sendMessage('Dinner under ₹9,000');
    const s = useStudioStore.getState();
    expect(s.activeLook!.source).toBe('rules');
    expect(s.messages.some((m) => m.source === 'system' && /Claude could not help/.test(m.content))).toBe(true);
  });

  it('asks Claude to interpret wording the rules cannot read, then still composes via the engine', async () => {
    const calls = mockApi({
      status: () => okJson({ ai: true }),
      analyze: () => okJson({ context: { occasion: 'dinner', mood: 'romantic', bodyType: null, season: null, formality: null, colorPreferences: ['burgundy'], constraints: [], summary: 'Evening' } }),
      outfit: () => okJson(outfit(['g-silk-dress', 'g-ballet-flats'])),
    });
    await initStudio();
    await sendMessage('something for when the lights go down low');
    expect(calls.map((c) => c.action)).toEqual(['status', 'analyze', 'outfit']);
    expect(useStudioStore.getState().dna.occasions).toEqual(['evening']);
    expect(useStudioStore.getState().activeLook!.source).toBe('claude');
  });

  it('keeps edits deterministic (rules) even when AI is connected', async () => {
    const calls = mockApi({ status: () => okJson({ ai: true }), outfit: () => okJson(outfit(['g-silk-dress', 'g-ballet-flats'])) });
    await initStudio();
    await sendMessage('Dinner under ₹9,000');
    const before = calls.length;
    await sendMessage('swap the shoes');
    expect(calls.length).toBe(before); // no model call for a plain edit
    expect(lastAssistant().source).toBe('rules');
  });
});

describe('explicit garment requirements', () => {
  const bottom = () => useStudioStore.getState().activeLook!.items.find((i) => i.garment.slot === 'bottom')!.garment;

  it('does not pass charcoal trousers off as black ones, and offers them for approval', async () => {
    await sendMessage('Dinner in Delhi, black trousers, under ₹10,000');
    const reply = lastAssistant();
    expect(reply.content).toMatch(/do not have black trousers/i);
    expect(reply.content).toMatch(/closest.*Pleated Wide Trousers in charcoal/i);
    expect(reply.content).toMatch(/proposal, not as black trousers/i);
    expect(reply.chips).toContain('Keep the Pleated Wide Trousers');
    expect(bottom().colorName).toBe('Charcoal');
    expect(useStudioStore.getState().locks).toEqual([]); // nothing locked until the user approves
    expect(useStudioStore.getState().dna.palette).toEqual(DEFAULT_DNA.palette); // not a palette rewrite
    expect(useStudioStore.getState().activeLook!.totalInr).toBeLessThanOrEqual(10000);
  });

  it('accepting the proposal locks it', async () => {
    await sendMessage('black trousers for dinner');
    await sendMessage('Keep the Pleated Wide Trousers');
    expect(useStudioStore.getState().locks).toContain('g-trousers');
  });

  it('uses and locks an exact match when one exists', async () => {
    await sendMessage('Dinner, white shirt, under ₹12,000');
    expect(lastAssistant().content).toMatch(/using the Poplin Shirt/);
    expect(useStudioStore.getState().locks).toContain('g-white-shirt');
    expect(useStudioStore.getState().activeLook!.items.some((i) => i.garment.id === 'g-white-shirt')).toBe(true);
  });

  it('uses black skirt exactly when asked', async () => {
    await sendMessage('Dinner, black skirt, under ₹15,000');
    expect(bottom().id).toBe('g-maxi-skirt');
    expect(lastAssistant().content).not.toMatch(/do not have/i);
  });

  it('says so when a locked piece blocks an exact match, instead of blaming the budget', async () => {
    await sendMessage('black trousers for dinner');
    await sendMessage('Keep the Pleated Wide Trousers');
    await sendMessage('Dinner, black skirt, under ₹15,000');
    expect(lastAssistant().content).toMatch(/bottom is locked to the Pleated Wide Trousers/);
    expect(lastAssistant().content).not.toMatch(/does not fit your budget/);
  });
});
