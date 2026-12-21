/**
 * Browser-side client for the styling API (/api/styling/:action). Maps every
 * failure — network, timeout, HTTP status, malformed body — to AIServiceError.
 */
import {
  AIServiceError,
  type AIErrorCode,
  type GarmentCard,
  type ImageAnalysis,
  type OutfitRecommendation,
  type StyleContext,
} from '../types/ai';

export const STYLING_API_BASE = '/api/styling';
/** Slightly longer than the server's SDK timeout so the server's error wins. */
export const CLIENT_TIMEOUT_MS = 90_000;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function codeForStatus(status: number): AIErrorCode {
  if (status === 401 || status === 403) return 'authentication';
  if (status === 429) return 'rate_limit';
  if (status === 408 || status === 504) return 'timeout';
  if (status === 400) return 'invalid_input';
  return 'api_error';
}

async function post(action: string, payload: unknown, timeoutMs: number): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${STYLING_API_BASE}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (cause) {
    if (controller.signal.aborted) {
      throw new AIServiceError('timeout', 'The styling request timed out.', { retryable: true, cause });
    }
    throw new AIServiceError('connection', 'Could not reach the styling service.', { retryable: true, cause });
  } finally {
    clearTimeout(timer);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = undefined;
  }

  if (!response.ok) {
    const err = isRecord(data) && isRecord(data.error) ? data.error : undefined;
    const code =
      typeof err?.code === 'string' ? (err.code as AIErrorCode) : codeForStatus(response.status);
    const retryable =
      typeof err?.retryable === 'boolean'
        ? err.retryable
        : code === 'rate_limit' || code === 'timeout' || response.status >= 500;
    const message = typeof err?.message === 'string' ? err.message : `Styling service error (${response.status}).`;
    throw new AIServiceError(code, message, { status: response.status, retryable });
  }
  if (!isRecord(data)) {
    throw new AIServiceError('invalid_response', 'Styling service returned an unreadable response.');
  }
  return data;
}

function field<T>(data: Record<string, unknown>, key: string): T {
  if (!isRecord(data[key])) {
    throw new AIServiceError('invalid_response', `Styling response is missing "${key}".`);
  }
  return data[key] as T;
}

export async function requestStyleContext(message: string, timeoutMs = CLIENT_TIMEOUT_MS): Promise<StyleContext> {
  return field<StyleContext>(await post('analyze', { message }, timeoutMs), 'context');
}

export async function requestImageAnalysis(imageUrl: string, timeoutMs = CLIENT_TIMEOUT_MS): Promise<ImageAnalysis> {
  return field<ImageAnalysis>(await post('image', { imageUrl }, timeoutMs), 'analysis');
}

export interface OutfitRequestOptions {
  budgetInr?: number
  mustInclude?: string[]
}

export async function requestOutfit(
  context: StyleContext,
  wardrobe: GarmentCard[],
  options: OutfitRequestOptions = {},
  timeoutMs = CLIENT_TIMEOUT_MS,
): Promise<OutfitRecommendation> {
  const outfit = field<OutfitRecommendation>(
    await post('outfit', { context, wardrobe, ...options }, timeoutMs),
    'outfit',
  );
  // JSON turns Date into string; the store expects a Date.
  return { ...outfit, createdAt: new Date() };
}

/**
 * Asks the server whether a model is connected. Any failure (no API on a static
 * host, network error, non-2xx) means "no AI": the app then runs on the rule
 * engine alone and says so. Never throws.
 */
export async function requestAiStatus(timeoutMs = 4_000): Promise<boolean> {
  try {
    const data = await post('status', {}, timeoutMs);
    return data.ai === true;
  } catch {
    return false;
  }
}
