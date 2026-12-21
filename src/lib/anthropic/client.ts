/**
 * Singleton Claude client.
 *
 * SECURITY: this module must only run server-side (API route, edge function,
 * Node script). The API key is read from the ANTHROPIC_API_KEY environment
 * variable and is never logged or exposed to the browser bundle. Do NOT
 * rename it to a VITE_-prefixed variable — Vite would inline it into client JS.
 */
import Anthropic from '@anthropic-ai/sdk';
import { AIServiceError } from '../../types/ai.js';

export const DEFAULT_MODEL = 'claude-opus-5-5';

let client: Anthropic | null = null;

function readApiKey(): string | undefined {
  // Access process via globalThis so this compiles under the browser-oriented
  // app tsconfig (no @types/node) while still working in Node at runtime.
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  const key = proc?.env?.ANTHROPIC_API_KEY;
  return key && key.trim() !== '' ? key : undefined;
}

/** Returns the shared Anthropic client, creating it on first use. */
export function getAnthropicClient(): Anthropic {
  if (client) return client;

  const apiKey = readApiKey();
  if (!apiKey) {
    throw new AIServiceError(
      'missing_api_key',
      'ANTHROPIC_API_KEY is not set. Copy .env.example to .env and add your key.',
    );
  }

  client = new Anthropic({ apiKey, maxRetries: 2, timeout: 60_000 });
  return client;
}

/** Test hook: inject a client (e.g. a mock) or reset the singleton with `null`. */
export function setAnthropicClient(next: Anthropic | null): void {
  client = next;
}

/**
 * Converts any thrown value into an AIServiceError. Messages never include the
 * API key or request headers.
 */
export function toAIServiceError(error: unknown): AIServiceError {
  if (error instanceof AIServiceError) return error;

  // Order matters: subclasses before their parents.
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return new AIServiceError('timeout', 'The styling service timed out. Please try again.', {
      retryable: true,
      cause: error,
    });
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AIServiceError('connection', 'Could not reach the styling service.', {
      retryable: true,
      cause: error,
    });
  }
  if (error instanceof Anthropic.AuthenticationError) {
    return new AIServiceError('authentication', 'The Anthropic API key was rejected.', {
      status: 401,
      cause: error,
    });
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new AIServiceError('rate_limit', 'Rate limit reached. Please wait and retry.', {
      status: 429,
      retryable: true,
      cause: error,
    });
  }
  if (error instanceof Anthropic.APIError) {
    const status = typeof error.status === 'number' ? error.status : undefined;
    return new AIServiceError('api_error', `Styling service error${status ? ` (${status})` : ''}.`, {
      status,
      retryable: status !== undefined && status >= 500,
      cause: error,
    });
  }
  return new AIServiceError('unknown', 'Unexpected error in styling service.', { cause: error });
}
