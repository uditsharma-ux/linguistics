/**
 * API middleware for authentication, rate limiting, and request validation.
 *
 * Production implementations should:
 * - Use Vercel Rate Limiting, BotID, or similar managed service
 * - Implement per-user authentication (tokens, sessions, etc.)
 * - Store metrics in persistent database, not in-memory
 * - Add CORS validation and origin whitelisting
 */

export interface RateLimitConfig {
  /** Maximum requests per window (default: 10) */
  maxRequests: number;
  /** Time window in ms (default: 60000 = 1 minute) */
  windowMs: number;
  /** Maximum concurrent requests (default: 2) */
  maxConcurrent: number;
}

interface RequestMetrics {
  count: number;
  resetTime: number;
  concurrent: number;
}

const metricsStore = new Map<string, RequestMetrics>();
const DEFAULT_CONFIG: RateLimitConfig = {
  maxRequests: 10,
  windowMs: 60000,
  maxConcurrent: 2,
};

/**
 * Check rate limits for a client (by IP, in production use real IPs).
 * Returns error message if limit exceeded, null if OK.
 */
export function checkRateLimit(clientId: string, config: RateLimitConfig = DEFAULT_CONFIG): string | null {
  const now = Date.now();
  const metrics = metricsStore.get(clientId) || { count: 0, resetTime: now + config.windowMs, concurrent: 0 };

  // Reset the request-count window if expired. `concurrent` tracks requests that are still
  // running, so it must survive a window reset or in-flight requests would stop being counted.
  if (now >= metrics.resetTime) {
    metrics.count = 0;
    metrics.resetTime = now + config.windowMs;
  }

  // Check request limit
  if (metrics.count >= config.maxRequests) {
    const secondsRemaining = Math.ceil((metrics.resetTime - now) / 1000);
    return `Rate limit exceeded. Please try again in ${secondsRemaining} seconds.`;
  }

  // Check concurrent limit
  if (metrics.concurrent >= config.maxConcurrent) {
    return 'Too many concurrent requests. Please wait for the previous request to complete.';
  }

  // Record metrics
  metrics.count++;
  metrics.concurrent++;
  metricsStore.set(clientId, metrics);

  return null;
}

/**
 * Decrement the concurrent request counter when an ACCEPTED request completes.
 * Call it exactly once per request for which checkRateLimit returned null, and never for a rejected one.
 */
export function releaseRateLimit(clientId: string): void {
  const metrics = metricsStore.get(clientId);
  if (metrics) {
    metrics.concurrent = Math.max(0, metrics.concurrent - 1);
  }
}

/**
 * Validate request size to prevent abuse.
 * Checks image base64 size to prevent exhausting Vercel function limits.
 */
export function validateRequestSize(body: unknown): string | null {
  if (typeof body === 'string') {
    // For string bodies (messages), check length
    if (body.length > 8000) {
      return 'Request too large. Maximum 8000 characters.';
    }
  } else if (typeof body === 'object' && body !== null) {
    const record = body as Record<string, unknown>;
    // For image uploads (data URLs), check size
    if (typeof record.imageUrl === 'string' && record.imageUrl.length > 6_700_000) {
      return 'Image too large. Maximum 5 MB. Consider compressing the image.';
    }
  }
  return null;
}

/**
 * Simple API key validation for DEMO_MODE.
 * Production should use proper JWT/OAuth.
 */
export function isValidApiKey(key: string): boolean {
  // In demo mode, accept any non-empty key
  // Production should validate against real credentials
  return key.length > 0 && key.startsWith('sk-') || process.env.NODE_ENV !== 'production';
}

/**
 * Extract client identifier (IP or session ID).
 * In production, use real IP from request headers respecting proxies.
 */
export function getClientId(req?: { headers?: Record<string, string> }): string {
  if (!req?.headers) return 'unknown';
  // Check for forwarded IP (behind proxy)
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.headers['x-real-ip'];
  return ip || 'unknown';
}
