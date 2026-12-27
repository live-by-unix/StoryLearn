import { describe, it, expect } from 'vitest';
import { checkRateLimit, getLimits, DEFAULT_LIMITS } from '../functions/_lib/ratelimit.js';

// Minimal fake D1: simulates the usage_limits upsert counter.
function fakeDb(startCount = 0) {
  let count = startCount;
  return {
    prepare() {
      return {
        bind(...params) {
          return {
            async first() {
              count += 1;
              return { request_count: count };
            },
            async all() { return { results: [] }; },
            async run() { return { meta: { changes: 1 } }; },
          };
        },
      };
    },
  };
}

describe('rate limiting', () => {
  it('allows requests under the limit and blocks over it', async () => {
    const env = { DB: fakeDb(0) };
    // story_generate limit = 5/hour; simulate 5 prior uses
    const db = fakeDb(4);
    env.DB = db;
    const r1 = await checkRateLimit(env, 'user1', 'story_generate');
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(0);
    const r2 = await checkRateLimit(env, 'user1', 'story_generate');
    expect(r2.allowed).toBe(false);
    expect(r2.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('limits are per-operation', async () => {
    const env = { DB: fakeDb(0) };
    for (let i = 0; i < 5; i++) {
      const r = await checkRateLimit(env, 'user2', 'story_generate');
      expect(r.allowed).toBe(true);
    }
    const grade = await checkRateLimit(env, 'user2', 'summary_grade');
    expect(grade.allowed).toBe(true);
  });

  it('supports env overrides', () => {
    const limits = getLimits({ RATE_LIMITS: JSON.stringify({ api_general: { limit: 5, windowSeconds: 60 } }) });
    expect(limits.api_general.limit).toBe(5);
    expect(limits.story_generate.limit).toBe(DEFAULT_LIMITS.story_generate.limit);
  });

  it('ignmores malformed overrides', () => {
    const limits = getLimits({ RATE_LIMITS: 'not json' });
    expect(limits.api_general.limit).toBe(DEFAULT_LIMITS.api_general.limit);
  });
});
