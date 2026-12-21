// @vitest-environment jsdom
import type Anthropic from '@anthropic-ai/sdk';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OutfitCanvas } from '../../../src/components/features/OutfitCanvas';
import { DEFAULT_MODEL, setAnthropicClient } from '../../../src/lib/anthropic/client';
import {
  analyzeConversationContext,
  collectUserContext,
  generateAndStoreOutfit,
  generateOutfitRecommendation,
  isRawComposedOutfit,
} from '../../../src/lib/outfit/generator';
import { useAtelierStore } from '../../../src/store/atelierStore';
import { AIServiceError, type StyleContext } from '../../../src/types/ai';

const context: StyleContext = {
  occasion: 'casual dinner',
  mood: 'effortless',
  bodyType: null,
  season: 'summer',
  formality: 'casual',
  colorPreferences: ['cream'],
  constraints: [],
  summary: 'Evening · Effortless · Summer',
};

const garment = (category: string, name: string) => ({
  category,
  name,
  color: 'Cream',
  style: 'Relaxed linen',
  occasionSuitability: 'Easy for a warm evening out.',
  why: 'Breathable and softly structured.',
});

const outfitPayload = {
  category: 'Evening · Effortless · Summer',
  title: 'Linen Ease',
  description: 'A relaxed three-piece for warm evenings.',
  garments: [
    garment('top', 'Linen Shirt'),
    garment('bottom', 'Wide Trouser'),
    garment('accessory', 'Woven Belt'),
  ],
  rationale: 'Tonal linen keeps the look calm and cohesive.',
};

const reply = (payload: unknown, stop_reason = 'end_turn') =>
  ({
    id: 'msg',
    type: 'message',
    role: 'assistant',
    model: DEFAULT_MODEL,
    content: [{ type: 'text', text: JSON.stringify(payload), citations: null }],
    stop_reason,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  }) as unknown as Anthropic.Beta.BetaMessage;

const create = vi.fn();

beforeEach(() => {
  create.mockReset();
  setAnthropicClient({ beta: { messages: { create } } } as unknown as Anthropic);
  act(() => useAtelierStore.setState({ outfitResults: [], conversationMessages: [] }));
});
afterEach(() => {
  cleanup();
  setAnthropicClient(null);
});

const msg = (role: 'user' | 'assistant', content: string) => ({ role, content });

describe('collectUserContext', () => {
  it('keeps only user messages, trimmed, most recent 6', () => {
    const msgs = [
      ...Array.from({ length: 8 }, (_, i) => msg('user', ` u${i} `)),
      msg('assistant', 'stylist reply'),
    ];
    expect(collectUserContext(msgs)).toBe('u2\nu3\nu4\nu5\nu6\nu7');
  });
  it('returns empty string with no user content', () => {
    expect(collectUserContext([msg('assistant', 'hi'), msg('user', '  ')])).toBe('');
  });
});

describe('analyzeConversationContext', () => {
  it('rejects when there are no user messages', async () => {
    await expect(analyzeConversationContext([])).rejects.toMatchObject({ code: 'invalid_input' });
    expect(create).not.toHaveBeenCalled();
  });
  it('extracts context from user messages via Claude', async () => {
    create.mockResolvedValue(reply(context));
    const result = await analyzeConversationContext([
      msg('user', 'Casual dinner'),
      msg('user', 'feeling effortless'),
    ]);
    expect(result).toEqual(context);
    expect(create.mock.calls[0][0].messages[0].content).toContain('Casual dinner\nfeeling effortless');
  });
});

describe('generateOutfitRecommendation', () => {
  it('parses garments with details and rationale into an OutfitResult', async () => {
    create.mockResolvedValue(reply(outfitPayload));
    const outfit = await generateOutfitRecommendation(context);
    expect(outfit.id).toBeTruthy();
    expect(outfit.title).toBe('Linen Ease');
    expect(outfit.rationale).toContain('Tonal linen');
    expect(outfit.createdAt).toBeInstanceOf(Date);
    expect(outfit.garments.map((g) => g.type)).toEqual(['Top', 'Bottom', 'Accessory']);
    expect(outfit.garments[0]).toMatchObject({
      name: 'Linen Shirt',
      specifications: 'Cream · Relaxed linen',
    });
    expect(outfit.garments[0].why).toContain('Breathable');
    expect(outfit.garments[0].why).toContain('warm evening');
    expect(new Set(outfit.garments.map((g) => g.id)).size).toBe(3);
  });

  it('sends the context to Claude', async () => {
    create.mockResolvedValue(reply(outfitPayload));
    await generateOutfitRecommendation(context);
    const arg = create.mock.calls[0][0];
    expect(arg.messages[0].content).toContain('casual dinner');
    expect(arg.output_config.format.type).toBe('json_schema');
  });

  it('rejects malformed responses', async () => {
    create.mockResolvedValue(reply({ ...outfitPayload, garments: [{ name: 'x' }] }));
    await expect(generateOutfitRecommendation(context)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('rejects unknown garment categories and too few garments', async () => {
    expect(isRawComposedOutfit({ ...outfitPayload, garments: [garment('hat', 'Cap')] })).toBe(false);
    create.mockResolvedValue(reply({ ...outfitPayload, garments: [garment('top', 'Shirt')] }));
    await expect(generateOutfitRecommendation(context)).rejects.toBeInstanceOf(AIServiceError);
  });

  it('surfaces refusals', async () => {
    create.mockResolvedValue(reply({}, 'refusal'));
    await expect(generateOutfitRecommendation(context)).rejects.toMatchObject({ code: 'refusal' });
  });
});

describe('generateAndStoreOutfit', () => {
  it('runs the full pipeline, adds to the store and renders in OutfitCanvas', async () => {
    create.mockResolvedValueOnce(reply(context)).mockResolvedValueOnce(reply(outfitPayload));
    render(<OutfitCanvas />);
    expect(screen.getByTestId('outfit-canvas-empty')).toBeTruthy();

    let outfit!: Awaited<ReturnType<typeof generateAndStoreOutfit>>;
    await act(async () => {
      outfit = await generateAndStoreOutfit([msg('user', 'Casual summer dinner, effortless')]);
    });

    expect(useAtelierStore.getState().outfitResults).toEqual([outfit]);
    expect(screen.queryByTestId('outfit-canvas-empty')).toBeNull();
    expect(screen.getByText('Linen Ease')).toBeTruthy();
  });

  it('defaults to the store conversation and stores nothing on failure', async () => {
    act(() =>
      useAtelierStore.getState().addMessage({
        id: '1', role: 'user', content: 'Wedding guest look', timestamp: new Date(),
      }),
    );
    create.mockResolvedValueOnce(reply(context)).mockResolvedValueOnce(reply({ bad: true }));
    await expect(generateAndStoreOutfit()).rejects.toMatchObject({ code: 'invalid_response' });
    expect(useAtelierStore.getState().outfitResults).toHaveLength(0);
    expect(create.mock.calls[0][0].messages[0].content).toContain('Wedding guest look');
  });
});
