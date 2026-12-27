import { json, err, handle } from '../_lib/http.js';
import { checkRateLimit } from '../_lib/ratelimit.js';

export const onRequestGet = handle(async (context) => {
  const rl = await checkRateLimit(context.env, `ip:${context.request.headers.get('CF-Connecting-IP') || 'unknown'}`, 'api_general');
  if (!rl.allowed) return err(429, 'Too many requests.', { retry_after_seconds: rl.retryAfterSeconds });
  return json({ status: 'ok', service: 'storylearn', version: '1.0.0', time: new Date().toISOString() });
});

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  return err(405, 'Method not allowed');
}
