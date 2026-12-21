import Anthropic from '@anthropic-ai/sdk';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_MODEL,
  getAnthropicClient,
  setAnthropicClient,
  toAIServiceError,
} from '../../../src/lib/anthropic/client';
import {
  analyzeStyleContext,
  explainRecommendation,
  generateOutfitRecommendation,
  isStyleContext,
} from '../../../src/lib/anthropic/styling';
import { AIServiceError, type GarmentCard, type StyleContext } from '../../../src/types/ai';

/* ---------- fixtures ---------- */

const context: StyleContext = {
  occasion: 'dinner date',
  mood: 'intimate',
  bodyType: 'tall, long torso',
  season: 'autumn',
  formality: 'smart-casual',
  colorPreferences: ['burgundy', 'cream'],
  constraints: ['no heels'],
  summary: 'Evening · Intimate · Autumn',
};

const wardrobe: GarmentCard[] = [
  { id: 'g-1', type: 'Base Layer', name: 'Silk Crew Tee', specifications: 'Off-white · M', why: '' },
  { id: 'g-2', type: 'Layer', name: 'Wool Blazer', specifications: 'Charcoal · 40R', why: '' },
  { id: 'g-3', type: 'Bottom', name: 'Pleated Trouser', specifications: 'Burgundy · 32', why: '' },
];

function message(
  payload: unknown,
  stop_reason: string = 'end_turn',
): Anthropic.Beta.BetaMessage {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return {
    id: 'msg_test',
    type: 'message',
    role: 'assistant',
    model: DEFAULT_MODEL,
    content: [{ type: 'text', text, citations: null }],
    stop_reason,
    stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 10 },
  } as unknown as Anthropic.Beta.BetaMessage;
}

const create = vi.fn();

function installMock() {
  setAnthropicClient({ beta: { messages: { create } } } as unknown as Anthropic);
}

beforeEach(() => {
  create.mockReset();
  installMock();
});

afterEach(() => {
  setAnthropicClient(null);
  vi.unstubAllEnvs();
});

/* ---------- client ---------- */

describe('getAnthropicClient', () => {
  it('throws missing_api_key when ANTHROPIC_API_KEY is unset', () => {
    setAnthropicClient(null);
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    expect(() => getAnthropicClient()).toThrowError(
      expect.objectContaining({ code: 'missing_api_key' }),
    );
  });

  it('returns the same instance on repeated calls (singleton)', () => {
    setAnthropicClient(null);
    vi.stubEnv('ANTHROPIC_API_KEY', 'sk-ant-test-not-real');
    const a = getAnthropicClient();
    const b = getAnthropicClient();
    expect(a).toBe(b);
    expect(a).toBeInstanceOf(Anthropic);
  });

  it('never includes the API key in error messages', () => {
    const err = toAIServiceError(new Anthropic.AuthenticationError(401, {}, 'bad key', new Headers()));
    expect(err.message).not.toContain('sk-ant');
  });
});

/* ---------- analyzeStyleContext ---------- */

describe('analyzeStyleContext', () => {
  it('extracts a typed StyleContext from the model response', async () => {
    create.mockResolvedValueOnce(message(context));
    const result = await analyzeStyleContext('Dinner date this autumn, something intimate, no heels.');
    expect(result).toEqual(context);
    expect(isStyleContext(result)).toBe(true);
  });

  it('sends structured-output schema, model, and refusal fallback config', async () => {
    create.mockResolvedValueOnce(message(context));
    await analyzeStyleContext('Dinner date');
    const params = create.mock.calls[0][0];
    expect(params.model).toBe('claude-opus-5-5');
    expect(params.fallbacks).toBe('default');
    expect(params.betas).toContain('server-side-fallback-2026-07-01');
    expect(params.output_config.format.type).toBe('json_schema');
    expect(params.messages[0].content).toContain('Dinner date');
  });

  it('rejects empty input without calling the API', async () => {
    await expect(analyzeStyleContext('   ')).rejects.toMatchObject({ code: 'invalid_input' });
    expect(create).not.toHaveBeenCalled();
  });

  it('throws invalid_response on malformed JSON', async () => {
    create.mockResolvedValueOnce(message('not json {'));
    await expect(analyzeStyleContext('Dinner')).rejects.toMatchObject({ code: 'invalid_response' });
  });

  it('throws invalid_response when the shape is wrong', async () => {
    create.mockResolvedValueOnce(message({ occasion: 42 }));
    await expect(analyzeStyleContext('Dinner')).rejects.toMatchObject({ code: 'invalid_response' });
  });

  it('throws refusal when stop_reason is refusal', async () => {
    create.mockResolvedValueOnce(message('', 'refusal'));
    await expect(analyzeStyleContext('Dinner')).rejects.toMatchObject({ code: 'refusal' });
  });
});

/* ---------- generateOutfitRecommendation ---------- */

describe('generateOutfitRecommendation', () => {
  const rawOutfit = {
    category: 'Evening · Intimate · Autumn',
    title: 'Grounded Elegance',
    description: 'Soft tailoring in warm, low-lit tones.',
    garmentIds: ['g-1', 'g-3', 'g-999'],
    garmentNotes: [
      { id: 'g-1', why: 'A quiet foundation.' },
      { id: 'g-3', why: 'Burgundy carries the evening.' },
    ],
    rationale: 'Cream and burgundy read warm by candlelight.',
  };

  it('maps garment ids to wardrobe items and drops unknown ids', async () => {
    create.mockResolvedValueOnce(message(rawOutfit));
    const outfit = await generateOutfitRecommendation(context, wardrobe);

    expect(outfit.title).toBe('Grounded Elegance');
    expect(outfit.garments.map((g) => g.id)).toEqual(['g-1', 'g-3']);
    expect(outfit.garments[1].why).toBe('Burgundy carries the evening.');
    expect(outfit.garments[1].name).toBe('Pleated Trouser');
    expect(outfit.id).toBeTruthy();
    expect(outfit.createdAt).toBeInstanceOf(Date);
  });

  it('includes context and wardrobe in the prompt', async () => {
    create.mockResolvedValueOnce(message(rawOutfit));
    await generateOutfitRecommendation(context, wardrobe);
    const content: string = create.mock.calls[0][0].messages[0].content;
    expect(content).toContain('dinner date');
    expect(content).toContain('g-2');
  });

  it('rejects an empty wardrobe', async () => {
    await expect(generateOutfitRecommendation(context, [])).rejects.toMatchObject({ code: 'invalid_input' });
    expect(create).not.toHaveBeenCalled();
  });

  it('throws when no referenced garment exists in the wardrobe', async () => {
    create.mockResolvedValueOnce(message({ ...rawOutfit, garmentIds: ['nope'] }));
    await expect(generateOutfitRecommendation(context, wardrobe)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('throws invalid_response when truncated by max_tokens', async () => {
    create.mockResolvedValueOnce(message('{"category":', 'max_tokens'));
    await expect(generateOutfitRecommendation(context, wardrobe)).rejects.toMatchObject({
      code: 'invalid_response',
      retryable: true,
    });
  });
});

/* ---------- explainRecommendation ---------- */

describe('explainRecommendation', () => {
  it('returns an editorial why for the garment', async () => {
    create.mockResolvedValueOnce(message({ why: '  Washed silk drapes without clinging.  ' }));
    const result = await explainRecommendation(wardrobe[0]);
    expect(result).toEqual({ garmentId: 'g-1', why: 'Washed silk drapes without clinging.' });
  });

  it('rejects an empty why', async () => {
    create.mockResolvedValueOnce(message({ why: '' }));
    await expect(explainRecommendation(wardrobe[0])).rejects.toMatchObject({ code: 'invalid_response' });
  });
});

/* ---------- API error scenarios ---------- */

describe('API error handling', () => {
  it.each([
    ['rate_limit', new Anthropic.RateLimitError(429, {}, 'slow down', new Headers()), true],
    ['authentication', new Anthropic.AuthenticationError(401, {}, 'bad key', new Headers()), false],
    ['timeout', new Anthropic.APIConnectionTimeoutError(), true],
    ['connection', new Anthropic.APIConnectionError({ message: 'offline' }), true],
    ['api_error', new Anthropic.InternalServerError(500, {}, 'boom', new Headers()), true],
  ])('maps SDK errors to %s', async (code, sdkError, retryable) => {
    create.mockRejectedValueOnce(sdkError);
    const promise = analyzeStyleContext('Dinner');
    await expect(promise).rejects.toBeInstanceOf(AIServiceError);
    await expect(promise).rejects.toMatchObject({ code, retryable });
  });

  it('wraps unknown errors', async () => {
    create.mockRejectedValueOnce(new Error('weird'));
    await expect(explainRecommendation(wardrobe[0])).rejects.toMatchObject({ code: 'unknown' });
  });
});
