// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  ATELIER_STORE_KEY,
  useAtelierStore,
  type ConversationMessage,
  type GarmentCard,
  type OutfitResult,
} from '../../src/store/atelierStore';

/* ---------- fixtures ---------- */

const garment = (overrides: Partial<GarmentCard> = {}): GarmentCard => ({
  id: 'g-1',
  type: 'Base Layer',
  name: 'Silk Crew Tee',
  specifications: 'Off-white · M',
  why: 'A soft foundation that lets the outer layers speak.',
  ...overrides,
});

const outfit = (overrides: Partial<OutfitResult> = {}): OutfitResult => ({
  id: 'o-1',
  category: 'Evening · Intimate · Autumn',
  title: 'Grounded Elegance',
  description: 'Quiet tones with a single burgundy accent.',
  garments: [
    garment(),
    garment({
      id: 'g-2',
      type: 'Layer',
      name: 'Wool Overshirt',
      specifications: 'Charcoal · L',
      alternatives: [garment({ id: 'g-2a', name: 'Cashmere Cardigan' })],
    }),
  ],
  rationale: 'Texture contrast keeps a tonal palette from going flat.',
  createdAt: new Date('2026-12-01T19:00:00.000Z'),
  ...overrides,
});

const message = (overrides: Partial<ConversationMessage> = {}): ConversationMessage => ({
  id: 'm-1',
  role: 'user',
  content: 'What should I wear to a candlelit dinner?',
  timestamp: new Date('2026-12-01T18:00:00.000Z'),
  ...overrides,
});

const readStorage = () => {
  const raw = localStorage.getItem(ATELIER_STORE_KEY);
  expect(raw).not.toBeNull();
  return JSON.parse(raw as string) as { state: Record<string, unknown>; version: number };
};

const INITIAL = {
  activeTab: 'stylist' as const,
  outfitResults: [],
  selectedOutfitId: null,
  conversationMessages: [],
};

beforeEach(() => {
  localStorage.clear();
  useAtelierStore.setState(INITIAL);
  localStorage.clear();
});

/* ---------- initialization ---------- */

describe('initial state', () => {
  it('starts on the stylist tab with empty collections and no selection', () => {
    const s = useAtelierStore.getState();
    expect(s.activeTab).toBe('stylist');
    expect(s.conversationMessages).toEqual([]);
    expect(s.outfitResults).toEqual([]);
    expect(s.selectedOutfitId).toBeNull();
  });

  it('exposes every action as a function', () => {
    const s = useAtelierStore.getState();
    for (const fn of [
      s.setActiveTab,
      s.addMessage,
      s.clearConversation,
      s.addOutfitResult,
      s.setSelectedOutfitId,
    ]) {
      expect(typeof fn).toBe('function');
    }
  });

  it('is consumable as a React hook', () => {
    const { result } = renderHook(() => useAtelierStore((s) => s.activeTab));
    expect(result.current).toBe('stylist');
    act(() => useAtelierStore.getState().setActiveTab('canvas'));
    expect(result.current).toBe('canvas');
  });
});

/* ---------- tabs ---------- */

describe('setActiveTab', () => {
  it('switches between stylist and canvas', () => {
    const { setActiveTab } = useAtelierStore.getState();
    setActiveTab('canvas');
    expect(useAtelierStore.getState().activeTab).toBe('canvas');
    setActiveTab('stylist');
    expect(useAtelierStore.getState().activeTab).toBe('stylist');
  });
});

/* ---------- conversation ---------- */

describe('conversation', () => {
  it('appends user and assistant messages in order', () => {
    const { addMessage } = useAtelierStore.getState();
    const q = message();
    const a = message({
      id: 'm-2',
      role: 'assistant',
      content: 'Lean into texture: silk under wool.',
      contextBox: 'Evening · Intimate · Autumn',
      timestamp: new Date('2026-12-01T18:00:05.000Z'),
    });
    addMessage(q);
    addMessage(a);

    const msgs = useAtelierStore.getState().conversationMessages;
    expect(msgs).toHaveLength(2);
    expect(msgs[0]).toEqual(q);
    expect(msgs[1]).toEqual(a);
    expect(msgs[1].contextBox).toBe('Evening · Intimate · Autumn');
  });

  it('does not mutate the previous messages array', () => {
    const before = useAtelierStore.getState().conversationMessages;
    useAtelierStore.getState().addMessage(message());
    expect(before).toHaveLength(0);
    expect(useAtelierStore.getState().conversationMessages).not.toBe(before);
  });

  it('clearConversation empties messages but leaves outfits and tab intact', () => {
    const s = useAtelierStore.getState();
    s.setActiveTab('canvas');
    s.addOutfitResult(outfit());
    s.addMessage(message());
    s.addMessage(message({ id: 'm-2', role: 'assistant', content: 'Sure.' }));

    useAtelierStore.getState().clearConversation();

    const after = useAtelierStore.getState();
    expect(after.conversationMessages).toEqual([]);
    expect(after.outfitResults).toHaveLength(1);
    expect(after.activeTab).toBe('canvas');
  });
});

/* ---------- outfits ---------- */

describe('outfit results', () => {
  it('appends outfits with nested garments and alternatives', () => {
    const { addOutfitResult } = useAtelierStore.getState();
    addOutfitResult(outfit());
    addOutfitResult(outfit({ id: 'o-2', title: 'Soft Structure' }));

    const results = useAtelierStore.getState().outfitResults;
    expect(results.map((o) => o.id)).toEqual(['o-1', 'o-2']);
    expect(results[0].garments).toHaveLength(2);
    expect(results[0].garments[1].alternatives?.[0].name).toBe('Cashmere Cardigan');
  });

  it('sets and clears the selected outfit id', () => {
    const { setSelectedOutfitId } = useAtelierStore.getState();
    setSelectedOutfitId('o-1');
    expect(useAtelierStore.getState().selectedOutfitId).toBe('o-1');
    setSelectedOutfitId(null);
    expect(useAtelierStore.getState().selectedOutfitId).toBeNull();
  });
});

/* ---------- persistence ---------- */

describe('localStorage persistence', () => {
  it('writes to the "atelier-store" key as valid JSON when a message is added', () => {
    expect(ATELIER_STORE_KEY).toBe('atelier-store');
    useAtelierStore.getState().addMessage(message());

    const stored = readStorage();
    expect(stored.state.conversationMessages).toEqual([
      { ...message(), timestamp: '2026-12-01T18:00:00.000Z' },
    ]);
  });

  it('persists activeTab, outfitResults, conversationMessages and styleContext only — not selectedOutfitId', () => {
    const s = useAtelierStore.getState();
    s.setActiveTab('canvas');
    s.addOutfitResult(outfit());
    s.addMessage(message());
    s.setSelectedOutfitId('o-1');

    const { state } = readStorage();
    expect(Object.keys(state).sort()).toEqual(
      ['activeTab', 'conversationMessages', 'outfitResults', 'styleContext'].sort(),
    );
    expect(state.activeTab).toBe('canvas');
    expect(state).not.toHaveProperty('selectedOutfitId');
    expect((state.outfitResults as OutfitResult[])[0].title).toBe('Grounded Elegance');
  });

  it('does not store action functions', () => {
    useAtelierStore.getState().addMessage(message());
    const raw = localStorage.getItem(ATELIER_STORE_KEY) as string;
    expect(raw).not.toContain('setActiveTab');
    expect(raw).not.toContain('addMessage');
  });

  it('rehydrates persisted state (simulated reload) and revives Date fields', async () => {
    const persisted = {
      state: {
        activeTab: 'canvas',
        outfitResults: [{ ...outfit(), createdAt: '2026-12-01T19:00:00.000Z' }],
        conversationMessages: [{ ...message(), timestamp: '2026-12-01T18:00:00.000Z' }],
      },
      version: 0,
    };
    // Reset in-memory state, then plant storage as a previous session would have left it.
    useAtelierStore.setState(INITIAL);
    localStorage.setItem(ATELIER_STORE_KEY, JSON.stringify(persisted));

    await useAtelierStore.persist.rehydrate();

    const s = useAtelierStore.getState();
    expect(s.activeTab).toBe('canvas');
    expect(s.selectedOutfitId).toBeNull();
    expect(s.conversationMessages).toHaveLength(1);
    expect(s.conversationMessages[0].timestamp).toBeInstanceOf(Date);
    expect(s.conversationMessages[0].timestamp.toISOString()).toBe('2026-12-01T18:00:00.000Z');
    expect(s.outfitResults[0].createdAt).toBeInstanceOf(Date);
    expect(s.outfitResults[0].garments).toHaveLength(2);
  });

  it('round-trips: state written by actions is restored after a reload', async () => {
    const s = useAtelierStore.getState();
    s.setActiveTab('canvas');
    s.addOutfitResult(outfit());
    s.addMessage(message());
    s.setSelectedOutfitId('o-1');
    const snapshot = localStorage.getItem(ATELIER_STORE_KEY) as string;

    // Simulate a fresh page: in-memory state wiped, storage survives.
    useAtelierStore.setState(INITIAL);
    localStorage.setItem(ATELIER_STORE_KEY, snapshot);
    await useAtelierStore.persist.rehydrate();

    const after = useAtelierStore.getState();
    expect(after.activeTab).toBe('canvas');
    expect(after.outfitResults).toEqual([outfit()]);
    expect(after.conversationMessages).toEqual([message()]);
    expect(after.selectedOutfitId).toBeNull();
  });

  it('uses the expected storage name in persist options', () => {
    expect(useAtelierStore.persist.getOptions().name).toBe('atelier-store');
  });
});
