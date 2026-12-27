// Route guards: authentication + general API rate limiting.

import { requireUser } from './auth.js';
import { checkRateLimit } from './ratelimit.js';
import { err } from './http.js';

// Authenticates the request and applies the general per-user API quota.
// Returns { userId } on success or a Response to return immediately.
export async function guard(context) {
  let userId;
  try {
    userId = await requireUser(context);
  } catch {
    return { response: err(401, 'Authentication required') };
  }
  const rl = await checkRateLimit(context.env, userId, 'api_general');
  if (!rl.allowed) {
    return {
      response: err(429, 'Too many requests. Please slow down.', {
        retry_after_seconds: rl.retryAfterSeconds,
      }),
    };
  }
  return { userId };
}

export function rateLimited(rl, message) {
  return err(429, message, { retry_after_seconds: rl.retryAfterSeconds });
}
