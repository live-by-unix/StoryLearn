// D1-backed rate limiting and usage accounting.
//
// Quotas are stored durably in the `usage_limits` table so limits survive
// edge-isolate recycling and cannot be bypassed by changing client identifiers:
// authenticated users are always keyed by their verified Clerk user id.

import { run, queryOne } from './db.js';

export const DEFAULT_LIMITS = {
  // operation: { limit, windowSeconds }
  api_general: { limit: 120, windowSeconds: 60 },
  story_generate: { limit: 5, windowSeconds: 3600 },
  summary_grade: { limit: 10, windowSeconds: 3600 },
  vocabulary_save: { limit: 60, windowSeconds: 3600 },
};

export function getLimits(env) {
  const base = { ...DEFAULT_LIMITS };
  if (env.RATE_LIMITS) {
    try {
      const overrides = JSON.parse(env.RATE_LIMITS);
      for (const [k, v] of Object.entries(overrides)) {
        if (base[k] && v && Number.isFinite(v.limit) && Number.isFinite(v.windowSeconds)) {
          base[k] = { limit: v.limit, windowSeconds: v.windowSeconds };
        }
      }
    } catch { /* ignore malformed override */ }
  }
  return base;
}

// Site owner account — exempt from all quotas.
const OWNER_USER_ID = 'user_3O2pCQo4CHL6BRdzM8U8A7RB4Qj';

// Comma-separated Clerk user ids exempt from all quotas (site owner/admin).
export function getExemptUsers(env) {
  const ids = new Set([OWNER_USER_ID]);
  if (env.RATE_LIMIT_EXEMPT_USERS) {
    for (const s of String(env.RATE_LIMIT_EXEMPT_USERS).split(',')) {
      const id = s.trim();
      if (id) ids.add(id);
    }
  }
  return ids;
}

function windowStart(now, windowSeconds) {
  const windowMs = windowSeconds * 1000;
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs).toISOString();
}

// Returns { allowed, remaining, retryAfterSeconds }.
// `subject` must be the verified Clerk user id for authenticated routes,
// or a stable IP-derived key for unauthenticated abuse protection.
export async function checkRateLimit(env, subject, operation) {
  if (getExemptUsers(env).has(subject)) {
    return { allowed: true, remaining: Infinity, retryAfterSeconds: 0, limit: Infinity };
  }
  const limits = getLimits(env);
  const cfg = limits[operation] || limits.api_general;
  const now = new Date();
  const ws = windowStart(now, cfg.windowSeconds);

  const row = await queryOne(
    env.DB,
    `INSERT INTO usage_limits (clerk_user_id, operation, request_count, window_start, updated_at)
     VALUES (?, ?, 1, ?, ?)
     ON CONFLICT(clerk_user_id, operation, window_start)
     DO UPDATE SET request_count = request_count + 1, updated_at = excluded.updated_at
     RETURNING request_count`,
    [subject, operation, ws, now.toISOString()]
  );

  const count = row?.request_count ?? 1;
  const allowed = count <= cfg.limit;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((new Date(ws).getTime() + cfg.windowSeconds * 1000 - now.getTime()) / 1000));

  return { allowed, remaining: Math.max(0, cfg.limit - count), retryAfterSeconds, limit: cfg.limit };
}

export async function recordAiUsage(env, userId, operation, model, usage = {}) {
  try {
    await run(
      env.DB,
      `INSERT INTO ai_usage (clerk_user_id, operation, model, prompt_tokens, completion_tokens, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, operation, model || null, usage.prompt_tokens || 0, usage.completion_tokens || 0, new Date().toISOString()]
    );
  } catch (e) {
    console.error('Failed to record AI usage:', e?.message || e);
  }
}
