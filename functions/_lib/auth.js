// Clerk session-token verification for Pages Functions.
// Verifies the JWT signature against Clerk's JWKS endpoint using `jose`,
// which is fully compatible with the Workers runtime.

import { createRemoteJWKSet, jwtVerify } from 'jose';
import { HttpError } from './http.js';

const jwksCache = new Map(); // frontendApi -> JWKS

function clerkFrontendApi(env) {
  // Preferred: derive from the publishable key (pk_<env>_<base64(host$)>).
  const pk = env.CLERK_PUBLISHABLE_KEY || env.VITE_CLERK_PUBLISHABLE_KEY;
  if (pk) {
    try {
      const payload = pk.split('_')[2];
      if (payload) {
        const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
        const host = decoded.split('$')[0];
        if (host) return host;
      }
    } catch { /* fall through */ }
  }
  return env.CLERK_FRONTEND_URL || null;
}

function getJwks(env) {
  const host = clerkFrontendApi(env);
  if (!host) return null;
  if (!jwksCache.has(host)) {
    jwksCache.set(host, createRemoteJWKSet(new URL(`https://${host}/.well-known/jwks.json`)));
  }
  return jwksCache.get(host);
}

function extractToken(request) {
  const auth = request.headers.get('Authorization');
  if (auth && auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(/(?:^|;\s*)__session=([^;]+)/);
  if (m) return decodeURIComponent(m[1]);
  return null;
}

// Returns the Clerk user id (JWT `sub`) or null when unauthenticated.
export async function getAuthUserId(request, env) {
  const token = extractToken(request);
  if (!token) return null;
  const jwks = getJwks(env);
  if (!jwks) {
    console.error('Clerk verification not configured (missing publishable key / frontend URL)');
    return null;
  }
  try {
    const issuer = `https://${clerkFrontendApi(env)}`;
    const { payload } = await jwtVerify(token, jwks, {
      issuer,
      algorithms: ['RS256'],
    });
    return payload.sub || null;
  } catch (e) {
    return null;
  }
}

// Throws 401 when the request has no valid Clerk session.
export async function requireUser(context) {
  const userId = await getAuthUserId(context.request, context.env);
  if (!userId) throw new HttpError(401, 'Authentication required');
  return userId;
}
