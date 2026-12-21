// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  generateOutfitFromContext,
  handleImageUpload,
  handleUserMessage,
  mergeStyleContext,
  retryLastAction,
} from '../../src/services/stylist';
import { requestStyleContext } from '../../src/services/stylingClient';
import { useAtelierStore } from '../../src/store/atelierStore';
import type { StyleContext } from '../../src/types/ai';

const ctx = (over: Partial<StyleContext> = {}): StyleContext => ({
  occasion: 'dinner', mood: 'intimate', bodyType: null, season: 'autumn', formality: null,
  colorPreferences: ['burgundy'], constraints: [], summary: 'Evening · Intimate', ...over,
});
const outfit = {
  id: 'o-1', category: 'Evening', title: 'Quiet Order', description: 'A restrained look.',
  garments: [{ id: '1', type: 'Blazers', name: 'Blazer', specifications: 'x', why: 'y' }],
  rationale: 'Pieces balance.', createdAt: '2026-01-01T00:00:00Z',
};
const analysis = {
  garments: [{ type: 'Layer', name: 'Blazer', color: 'navy', details: 'wool' }],
  colors: ['navy', 'cream'], styleInsights: 'Tailored.', context: ctx({ mood: 'polished' }),
};
const image = { id: 'i1', name: 'a.png', url: 'data:image/png;base64,AAAA', status: 'uploaded' as const, timestamp: new Date() };

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const fail = (status: number, code: string, retryable = false) =>
  new Response(JSON.stringify({ error: { code, message: 'server text', retryable } }), { status });

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  useAtelierStore.setState({
    conversationMessages: [], outfitResults: [], styleContext: null,
    pendingRequests: 0, aiError: null, selectedOutfitId: null,
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('handleUserMessage', () => {
  it('analyzes the message, stores context, adds outfit + assistant reply', async () => {
    fetchMock.mockResolvedValueOnce(ok({ context: ctx() })).mockResolvedValueOnce(ok({ outfit }));
    await handleUserMessage('Dinner date, autumn');

    expect(fetchMock.mock.calls[0][0]).toBe('/api/styling/analyze');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ message: 'Dinner date, autumn' });
    expect(fetchMock.mock.calls[1][0]).toBe('/api/styling/outfit');
    const outfitReq = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(outfitReq.context.occasion).toBe('dinner');
    expect(outfitReq.wardrobe.length).toBeGreaterThan(0);

    const s = useAtelierStore.getState();
    expect(s.styleContext?.occasion).toBe('dinner');
    expect(s.outfitResults).toHaveLength(1);
    expect(s.outfitResults[0].createdAt).toBeInstanceOf(Date);
    expect(s.selectedOutfitId).toBe('o-1');
    const reply = s.conversationMessages[0];
    expect(reply.role).toBe('assistant');
    expect(reply.content).toContain('Quiet Order');
    expect(reply.contextBox).toBe('Evening · Intimate');
    expect(s.pendingRequests).toBe(0);
    expect(s.aiError).toBeNull();
  });

  it('shows the typing state (pendingRequests) while in flight', async () => {
    let release!: (r: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((r) => (release = r)));
    const p = handleUserMessage('hi');
    expect(useAtelierStore.getState().pendingRequests).toBe(1);
    release(fail(500, 'api_error'));
    await p;
    expect(useAtelierStore.getState().pendingRequests).toBe(0);
  });

  it('preserves context across messages', async () => {
    useAtelierStore.setState({ styleContext: ctx({ constraints: ['no heels'] }) });
    fetchMock
      .mockResolvedValueOnce(ok({ context: ctx({ occasion: null, mood: null, constraints: ['no wool'], colorPreferences: ['cream'] }) }))
      .mockResolvedValueOnce(ok({ outfit }));
    await handleUserMessage('also cream, no wool');
    const c = useAtelierStore.getState().styleContext!;
    expect(c.occasion).toBe('dinner');
    expect(c.constraints).toEqual(['no heels', 'no wool']);
    expect(c.colorPreferences).toEqual(['burgundy', 'cream']);
  });

  it.each([
    [401, 'authentication', false, 'API key invalid—check environment'],
    [429, 'rate_limit', true, 'Too many requests, please wait...'],
    [504, 'timeout', true, 'Styling analysis taking longer than expected...'],
    [503, 'api_error', true, 'Service temporarily unavailable'],
  ])('HTTP %i → friendly error', async (status, code, retryable, text) => {
    fetchMock.mockResolvedValueOnce(fail(status, code, retryable));
    await handleUserMessage('hi');
    const { aiError, outfitResults } = useAtelierStore.getState();
    expect(aiError).toEqual({ code, message: text, retryable });
    expect(outfitResults).toHaveLength(0);
  });

  it('network failure → connection error; client abort → timeout', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await handleUserMessage('hi');
    expect(useAtelierStore.getState().aiError?.code).toBe('connection');

    vi.useFakeTimers();
    fetchMock.mockImplementationOnce(
      (_u: string, init: RequestInit) =>
        new Promise((_res, rej) => init.signal!.addEventListener('abort', () => rej(new DOMException('a', 'AbortError')))),
    );
    const p = requestStyleContext('hi', 1000).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(1001);
    expect(await p).toMatchObject({ code: 'timeout', retryable: true });
    vi.useRealTimers();
  });

  it('refusal is shown as an assistant reply, not an error banner', async () => {
    fetchMock.mockResolvedValueOnce(fail(422, 'refusal'));
    await handleUserMessage('hi');
    const s = useAtelierStore.getState();
    expect(s.aiError).toBeNull();
    expect(s.conversationMessages[0].content).toBe('The stylist declined this request.');
  });

  it('retryLastAction re-runs the failed request', async () => {
    fetchMock.mockResolvedValueOnce(fail(429, 'rate_limit', true));
    await handleUserMessage('hi');
    expect(useAtelierStore.getState().aiError).not.toBeNull();
    fetchMock.mockResolvedValueOnce(ok({ context: ctx() })).mockResolvedValueOnce(ok({ outfit }));
    await retryLastAction();
    expect(useAtelierStore.getState().aiError).toBeNull();
    expect(useAtelierStore.getState().outfitResults).toHaveLength(1);
  });
});

describe('handleImageUpload', () => {
  it('analyzes the image then composes an outfit from its context', async () => {
    fetchMock.mockResolvedValueOnce(ok({ analysis })).mockResolvedValueOnce(ok({ outfit }));
    await handleImageUpload(image);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/styling/image');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ imageUrl: image.url });
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).context.mood).toBe('polished');
    const s = useAtelierStore.getState();
    expect(s.conversationMessages[0].content).toContain('Tailored.');
    expect(s.conversationMessages[0].contextBox).toBe('Palette · navy, cream');
    expect(s.outfitResults).toHaveLength(1);
  });
});

describe('generateOutfitFromContext', () => {
  it('errors without context, composes with it', async () => {
    await generateOutfitFromContext();
    expect(useAtelierStore.getState().aiError?.code).toBe('invalid_input');
    expect(fetchMock).not.toHaveBeenCalled();
    useAtelierStore.setState({ styleContext: ctx() });
    fetchMock.mockResolvedValueOnce(ok({ outfit }));
    await generateOutfitFromContext();
    expect(useAtelierStore.getState().outfitResults).toHaveLength(1);
  });
});

describe('mergeStyleContext', () => {
  it('returns next when there is no previous context', () => {
    expect(mergeStyleContext(null, ctx())).toEqual(ctx());
  });
});
