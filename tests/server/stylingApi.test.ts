import Anthropic from '@anthropic-ai/sdk';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAnthropicClient } from '../../src/lib/anthropic/client';
import { handleStylingRequest } from '../../src/server/stylingApi';

const create = vi.fn();
const reply = (payload: unknown) => ({
  content: [{ type: 'text', text: JSON.stringify(payload) }],
  stop_reason: 'end_turn',
});
const context = {
  occasion: 'dinner', mood: null, bodyType: null, season: 'autumn', formality: null,
  colorPreferences: [], constraints: [], summary: 'Evening · Autumn',
};
const imageAnalysis = {
  garments: [{ type: 'Layer', name: 'Blazer', color: 'navy', details: 'wool, single-breasted' }],
  colors: ['navy'], styleInsights: 'Tailored and restrained.', context,
};
const wardrobe = [{ id: 'g-1', type: 'Layer', name: 'Blazer', specifications: 'Navy', why: '' }];

beforeEach(() => {
  create.mockReset();
  setAnthropicClient({ beta: { messages: { create } } } as unknown as Anthropic);
});
afterEach(() => setAnthropicClient(null));

describe('handleStylingRequest', () => {
  it('analyze: calls Claude with the user message and returns context', async () => {
    create.mockResolvedValueOnce(reply(context));
    const res = await handleStylingRequest('analyze', { message: 'Dinner this autumn' });
    expect(res).toEqual({ status: 200, body: { context } });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0].messages[0].content).toContain('Dinner this autumn');
  });

  it('image: sends a base64 image block and parses the analysis', async () => {
    create.mockResolvedValueOnce(reply(imageAnalysis));
    const res = await handleStylingRequest('image', { imageUrl: 'data:image/png;base64,AAAA' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ analysis: imageAnalysis });
    const content = create.mock.calls[0][0].messages[0].content;
    expect(content[0]).toEqual({
      type: 'image',
      source: { type: 'base64', media_type: 'image/png', data: 'AAAA' },
    });
  });

  it('image: rejects unsupported data URLs without calling Claude', async () => {
    const res = await handleStylingRequest('image', { imageUrl: 'data:image/svg+xml;base64,AAAA' });
    expect(res.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it('outfit: composes from the wardrobe', async () => {
    create.mockResolvedValueOnce(
      reply({ category: 'Evening', title: 'Quiet Order', description: 'd', garmentIds: ['g-1'],
        garmentNotes: [{ id: 'g-1', why: 'Structure.' }], rationale: 'r' }),
    );
    const res = await handleStylingRequest('outfit', { context, wardrobe });
    expect(res.status).toBe(200);
    const outfit = (res.body as { outfit: { garments: { why: string }[] } }).outfit;
    expect(outfit.garments[0].why).toBe('Structure.');
  });

  it('outfit: validates the request body', async () => {
    expect((await handleStylingRequest('outfit', { context })).status).toBe(400);
  });

  it('unknown action → 404', async () => {
    expect((await handleStylingRequest('nope', {})).status).toBe(404);
  });

  it.each([
    ['auth', new Anthropic.AuthenticationError(401, {}, 'x', new Headers()), 401, 'authentication', false],
    ['rate limit', new Anthropic.RateLimitError(429, {}, 'x', new Headers()), 429, 'rate_limit', true],
    ['timeout', new Anthropic.APIConnectionTimeoutError(), 504, 'timeout', true],
    ['5xx', new Anthropic.InternalServerError(503, {}, 'x', new Headers()), 503, 'api_error', true],
  ])('maps %s errors to status/code/retryable', async (_n, err, status, code, retryable) => {
    create.mockRejectedValueOnce(err);
    const res = await handleStylingRequest('analyze', { message: 'hi' });
    expect(res.status).toBe(status);
    expect(res.body).toEqual({ error: { code, message: expect.any(String), retryable } });
  });

  it('refusal stop_reason → 422 refusal', async () => {
    create.mockResolvedValueOnce({ content: [], stop_reason: 'refusal' });
    const res = await handleStylingRequest('analyze', { message: 'hi' });
    expect(res.status).toBe(422);
    expect((res.body as { error: { code: string } }).error.code).toBe('refusal');
  });
});
