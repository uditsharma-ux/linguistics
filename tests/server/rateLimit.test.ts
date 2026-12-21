import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/styling/[action]';
import { checkRateLimit, releaseRateLimit, type RateLimitConfig } from '../../src/server/middleware';

const CFG: RateLimitConfig = { maxRequests: 100, windowMs: 60_000, maxConcurrent: 2 };

describe('middleware: concurrency slots', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('a rejected request never releases a slot it did not acquire', () => {
    const id = 'mw-rejected';
    expect(checkRateLimit(id, CFG)).toBeNull();
    expect(checkRateLimit(id, CFG)).toBeNull();
    expect(checkRateLimit(id, CFG)).toMatch(/concurrent/i); // third is rejected
    // Only the two accepted requests release. After one release, exactly one slot is free again.
    releaseRateLimit(id);
    expect(checkRateLimit(id, CFG)).toBeNull();
    expect(checkRateLimit(id, CFG)).toMatch(/concurrent/i);
  });

  it('keeps active concurrent requests counted when the time window resets', () => {
    const id = 'mw-window';
    expect(checkRateLimit(id, CFG)).toBeNull();
    expect(checkRateLimit(id, CFG)).toBeNull(); // two still running
    vi.advanceTimersByTime(CFG.windowMs + 1_000); // window expires while they run
    expect(checkRateLimit(id, CFG)).toMatch(/concurrent/i); // still at the concurrency limit
    releaseRateLimit(id);
    expect(checkRateLimit(id, CFG)).toBeNull(); // frees up only when one finishes
  });

  it('still resets the request count when the window expires', () => {
    const id = 'mw-count';
    const cfg: RateLimitConfig = { maxRequests: 2, windowMs: 1_000, maxConcurrent: 5 };
    expect(checkRateLimit(id, cfg)).toBeNull();
    releaseRateLimit(id);
    expect(checkRateLimit(id, cfg)).toBeNull();
    releaseRateLimit(id);
    expect(checkRateLimit(id, cfg)).toMatch(/rate limit/i);
    vi.advanceTimersByTime(1_500);
    expect(checkRateLimit(id, cfg)).toBeNull();
  });
});

/* ---- handler level: uses the real limiter with the handler's real config (max 2 concurrent) */

const hold = vi.hoisted(() => ({ pending: [] as Array<() => void> }));
vi.mock('../../src/server/stylingApi', () => ({
  handleStylingRequest: vi.fn(
    () => new Promise((resolve) => { hold.pending.push(() => resolve({ status: 200, body: { ok: true } })); }),
  ),
}));

function call(ip: string, action: string | undefined, body: unknown = { message: 'hi' }) {
  const out: { status: number; body: unknown } = { status: 0, body: null };
  const res = {
    status(c: number) { out.status = c; return res; },
    setHeader() {},
    json(b: unknown) { out.body = b; },
  };
  const done = handler({ method: 'POST', query: { action }, body, headers: { 'x-forwarded-for': ip } }, res);
  return { out, done };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('handler: slot accounting', () => {
  it('a 429 rejection does not free a slot held by an in-flight request', async () => {
    const ip = '10.0.0.1';
    const a = call(ip, 'analyze'); const b = call(ip, 'analyze'); await tick(); // two in flight
    const c = call(ip, 'analyze'); await c.done;
    expect(c.out.status).toBe(429);
    const d = call(ip, 'analyze'); await d.done;
    expect(d.out.status).toBe(429); // before the fix the rejected c released a slot, so d was accepted
    hold.pending.splice(0).forEach((r) => r());
    await Promise.all([a.done, b.done]);
  });

  it('validation errors release their slot exactly once (no double release)', async () => {
    const ip = '10.0.0.2';
    const a = call(ip, 'analyze'); await tick(); // one legitimate request in flight (1 slot held)
    // Two requests that fail validation. Each acquires and releases its own slot only.
    const bad1 = call(ip, undefined); await bad1.done;
    const bad2 = call(ip, 'analyze', { imageUrl: 'x'.repeat(6_700_001) }); await bad2.done;
    expect(bad1.out.status).toBe(400);
    expect(bad2.out.status).toBe(413);
    // Slot of `a` must still be held: with a second in flight we are at the limit (2), a third is rejected.
    const b = call(ip, 'analyze'); await tick();
    const c = call(ip, 'analyze'); await c.done;
    expect(c.out.status).toBe(429);
    hold.pending.splice(0).forEach((r) => r());
    await Promise.all([a.done, b.done]);
    // All slots free again afterwards.
    const e = call(ip, 'analyze'); await tick(); hold.pending.splice(0).forEach((r) => r()); await e.done;
    expect(e.out.status).toBe(200);
  });
});
