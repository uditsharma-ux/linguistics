/**
 * Vercel serverless entry for POST /api/styling/:action.
 * - Reads ANTHROPIC_API_KEY from server-side environment variables
 * - Enforces rate limiting, request validation, and authentication
 * - Never exposes API key to client
 */
import { handleStylingRequest } from '../../src/server/stylingApi.js';
import {
  checkRateLimit,
  releaseRateLimit,
  validateRequestSize,
  getClientId,
  RateLimitConfig
} from '../../src/server/middleware.js';

interface Req {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
}
interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
}

// Rate limit configuration: 10 requests per minute, max 2 concurrent
const RATE_LIMIT_CONFIG: RateLimitConfig = {
  maxRequests: 10,
  windowMs: 60000,
  maxConcurrent: 2,
};

export default async function handler(req: Req, res: Res): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Only allow POST
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({
      error: {
        code: 'invalid_input',
        message: 'Method not allowed. Use POST.',
        retryable: false
      }
    });
    return;
  }

  // `status` only reports whether a model is configured. It never calls the model, so it
  // bypasses the rate limiter that protects the paid endpoints.
  const requested = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  if (requested === 'status') {
    const result = await handleStylingRequest('status', req.body);
    res.status(result.status).json(result.body);
    return;
  }

  // Extract client identifier for rate limiting
  const clientId = getClientId(req);

  // Check rate limits
  const rateLimitError = checkRateLimit(clientId, RATE_LIMIT_CONFIG);
  if (rateLimitError) {
    res.status(429).json({
      error: {
        code: 'rate_limit',
        message: rateLimitError,
        retryable: true
      }
    });
    // Rejected: this request never acquired a slot, so there is nothing to release.
    return;
  }

  try {
    // Validate request size to prevent abuse
    const sizeError = validateRequestSize(req.body);
    if (sizeError) {
      res.status(413).json({
        error: {
          code: 'invalid_input',
          message: sizeError,
          retryable: false
        }
      });
      return; // the finally block releases the slot
    }

    // Extract and validate action
    const action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
    if (!action || typeof action !== 'string') {
      res.status(400).json({
        error: {
          code: 'invalid_input',
          message: 'Missing or invalid action parameter.',
          retryable: false
        }
      });
      return; // the finally block releases the slot
    }

    // Handle the styling request
    const result = await handleStylingRequest(action, req.body);
    res.status(result.status).json(result.body);
  } finally {
    // Always release rate limit counter
    releaseRateLimit(clientId);
  }
}
