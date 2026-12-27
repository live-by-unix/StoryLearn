// Global Pages Functions middleware: security headers + CORS for /api/*.

const SECURE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function corsHeaders(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/')) return {};
  const origin = request.headers.get('Origin');
  const allowed = new Set(
    (env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  allowed.add(url.origin); // same-origin always allowed
  const headers = {};
  if (origin && allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

export async function onRequest(context) {
  const { request, env } = context;
  const cors = corsHeaders(request, env);

  // Preflight
  if (request.method === 'OPTIONS' && new URL(request.url).pathname.startsWith('/api/')) {
    return new Response(null, { status: 204, headers: cors });
  }

  const res = await context.next();
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURE_HEADERS)) headers.set(k, v);
  for (const [k, v] of Object.entries(cors)) headers.set(k, v);
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}
